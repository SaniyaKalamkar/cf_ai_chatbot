# Cloudflare AI Chat Application

AI-powered chat application built on Cloudflare Workers AI with a persistent memory.

## Features

✅ **LLM**: Llama 3.3 via Workers AI  
✅ **Workflow**: Durable Objects coordination  
✅ **User Input**: Interactive chat interface  
✅ **Memory**: Persistent conversation history  

## Architecture

- **Workers AI**: Llama 3.3 language model
- **Durable Objects**: Session-based conversation memory
- **Cloudflare Workers**: Serverless runtime
- **TypeScript**: Type-safe development

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Login to Cloudflare**
   ```bash
   wrangler login
   ```

3. **Test locally**
   ```bash
   npm run dev
   ```

4. **Deploy to Cloudflare**
   ```bash
   npm run deploy
   ```

## Project Structure

```
cloudflare-ai-chat/
├── src/
│   ├── index.ts      # Main Worker entry point
│   └── memory.ts     # Durable Object for state
├── wrangler.toml     # Cloudflare configuration
├── package.json      # Dependencies
├── tsconfig.json     # TypeScript config
└── README.md         # This file
└──PROMPTS.md         # Prompts sent to Claude to create this application
└──convo.png          #Image of working application
```

## How It Works

1. User sends message via chat UI
2. Worker receives request and creates/retrieves Durable Object
3. Conversation history loaded from Durable Object storage
4. Message sent to Llama 3.3 on Workers AI
5. Response saved to Durable Object and returned to user

## Demo

**(https://ai-chat-app.saniya-kalamkar.workers.dev)**

## Working App
View example conversation: chat-ui.png

## Technologies

- Cloudflare Workers AI
- Durable Objects
- TypeScript
- Llama 3.3 (70B Instruct)

