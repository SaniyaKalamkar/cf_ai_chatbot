// Export Durable Object class
export { ChatMemory } from './memory';

interface Env {
  AI: any;
  MEMORY: DurableObjectNamespace;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    
    // Handle CORS
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        }
      });
    }
    
    // API endpoint for chat
    if (url.pathname === '/api/chat' && request.method === 'POST') {
      try {
        const { message, sessionId } = await request.json();
        
        // Get Durable Object instance for this session
        const id = env.MEMORY.idFromName(sessionId);
        const stub = env.MEMORY.get(id);
        
        // Get conversation history from Durable Object
        const historyResponse = await stub.fetch('http://internal/history');
        const history = await historyResponse.json();
        
        // Build messages array for LLM
        const messages = [
          { role: 'system', content: 'You are a helpful AI assistant built.' },
          ...history,
          { role: 'user', content: message }
        ];
        
        // Call Workers AI using Meta Llama 3.3
        const aiResponse = await env.AI.run(
          '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
          {
            messages,
            max_tokens: 1000,
            temperature: 0.7
          }
        );
        
        const aiMessage = aiResponse.response;
        
        // Save messages to a  Durable Object
        await stub.fetch('http://internal/add', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify([
            { role: 'user', content: message },
            { role: 'assistant', content: aiMessage }
          ])
        });
        
        return new Response(JSON.stringify({ response: aiMessage }), {
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
          }
        });
      } catch (error: any) {
        console.error('Error:', error);
        return new Response(JSON.stringify({ error: error.message }), {
          status: 500,
          headers: { 
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
          }
        });
      }
    }
    
    // get chat UI
    if (url.pathname === '/' || url.pathname === '/index.html') {
      return new Response(HTML_CONTENT, {
        headers: { 'Content-Type': 'text/html' }
      });
    }
    
    return new Response('Not Found', { status: 404 });
  }
};

const HTML_CONTENT = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Cloudflare AI Chat </title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .container {
      background: white;
      border-radius: 16px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
      max-width: 800px;
      width: 100%;
      height: 600px;
      display: flex;
      flex-direction: column;
    }
    .header {
      padding: 20px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border-radius: 16px 16px 0 0;
    }
    .header h1 { font-size: 24px; margin-bottom: 5px; }
    .header p { font-size: 14px; opacity: 0.9; }
    #messages {
      flex: 1;
      overflow-y: auto;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .message {
      max-width: 70%;
      padding: 12px 16px;
      border-radius: 12px;
      animation: fadeIn 0.3s;
      word-wrap: break-word;
    }
    .user {
      background: #667eea;
      color: white;
      align-self: flex-end;
      border-bottom-right-radius: 4px;
    }
    .assistant {
      background: #f3f4f6;
      color: #1f2937;
      align-self: flex-start;
      border-bottom-left-radius: 4px;
    }
    .loading {
      background: #f3f4f6;
      color: #6b7280;
      align-self: flex-start;
      border-bottom-left-radius: 4px;
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .input-container {
      padding: 20px;
      border-top: 1px solid #e5e7eb;
      display: flex;
      gap: 10px;
    }
    #input {
      flex: 1;
      padding: 12px 16px;
      border: 2px solid #e5e7eb;
      border-radius: 8px;
      font-size: 14px;
      outline: none;
      transition: border-color 0.2s;
    }
    #input:focus { border-color: #667eea; }
    button {
      padding: 12px 24px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.2s;
    }
    button:hover { transform: translateY(-2px); }
    button:active { transform: translateY(0); }
    button:disabled {
      opacity: 0.6;
      cursor: not-allowed;
      transform: none;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Cloudflare AI Chat</h1>
      <p>Using Llama 3.3 on Workers AI</p>
    </div>
    <div id="messages"></div>
    <div class="input-container">
      <input id="input" type="text" placeholder="Type your message..." />
      <button id="sendBtn">Send</button>
    </div>
  </div>

  <script>
    const sessionId = 'session-' + Math.random().toString(36).substring(7);
    const messagesDiv = document.getElementById('messages');
    const input = document.getElementById('input');
    const sendBtn = document.getElementById('sendBtn');

    function addMessage(role, content) {
      const div = document.createElement('div');
      const id = 'msg-' + Date.now() + Math.random();
      div.id = id;
      div.className = 'message ' + role;
      div.textContent = content;
      messagesDiv.appendChild(div);
      messagesDiv.scrollTop = messagesDiv.scrollHeight;
      return id;
    }

    async function sendMessage() {
      const message = input.value.trim();
      if (!message) return;

      input.disabled = true;
      sendBtn.disabled = true;

      addMessage('user', message);
      input.value = '';

      const loadingId = addMessage('loading', 'Thinking...');

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message, sessionId })
        });

        const data = await response.json();
        
        document.getElementById(loadingId).remove();
        
        if (data.response) {
          addMessage('assistant', data.response);
        } else if (data.error) {
          addMessage('assistant', 'Error: ' + data.error);
        } else {
          addMessage('assistant', 'Sorry, I encountered an error.');
        }
      } catch (error) {
        document.getElementById(loadingId).remove();
        addMessage('assistant', 'Error: Could not reach the server.');
        console.error('Error:', error);
      }

      input.disabled = false;
      sendBtn.disabled = false;
      input.focus();
    }

    sendBtn.addEventListener('click', sendMessage);

    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        sendMessage();
      }
    });

    
    addMessage('assistant', 'Hello! I am an AI assistant running on Cloudflare Workers AI using Llama 3.3. How may I help you? ');
  </script>
</body>
</html>`;