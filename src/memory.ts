//Durable Object for persistent conversation memory
export class ChatMemory {
  state: DurableObjectState;
  messages: Array<{ role: string; content: string }>;

  constructor(state: DurableObjectState) {
    this.state = state;
    this.messages = [];
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    // Load messages from storage on first access
    if (this.messages.length === 0) {
      const stored = await this.state.storage.get('messages');
      this.messages = stored || [];
    }

    // Get conversation history
    if (url.pathname === '/history') {
      return new Response(JSON.stringify(this.messages), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Add new messages to history
    if (url.pathname === '/add' && request.method === 'POST') {
      const newMessages = await request.json();
      this.messages.push(...newMessages);

      // Keep only last 20 messages to manage memory
      if (this.messages.length > 20) {
        this.messages = this.messages.slice(-20);
      }

      // Persist to durable storage
      await this.state.storage.put('messages', this.messages);

      return new Response(JSON.stringify({ success: true }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Clear conversation history
    if (url.pathname === '/clear' && request.method === 'POST') {
      this.messages = [];
      await this.state.storage.delete('messages');
      
      return new Response(JSON.stringify({ success: true }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response('Not Found', { status: 404 });
  }
}