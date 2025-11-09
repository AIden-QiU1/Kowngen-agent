# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Knowgen Agent is a Next.js 15 chat application built with React 19, featuring AI-powered conversations with multiple model support. The application uses the Mastra framework for agent management and supports various AI model providers through ModelScope.

## Architecture

### Core Stack
- **Frontend**: Next.js 15 with App Router, React 19, TypeScript
- **UI**: Tailwind CSS v4, Radix UI components, Lucide icons
- **State Management**: Zustand for provider/model selection
- **AI Framework**: Mastra with AI SDK integration
- **Model Providers**: ModelScope (deepseek, Qwen, GLM, DeepSeek-V3)

### Key Directories
- `src/app/` - Next.js App Router pages and API routes
- `src/components/` - React components organized by feature
  - `ai-elements/` - Core chat UI components (conversation, message, reasoning, sources)
  - `chat-ui/` - Chat-specific components (input, model selection)
  - `ui/` - Reusable UI primitives (button, input, card, etc.)
- `src/mastra/` - Agent configuration and MCP client setup
- `src/store/` - Zustand state management
- `src/hooks/` - Custom React hooks
- `src/lib/` - Utility functions and configurations

### Component System
The chat UI is built around a sophisticated component hierarchy:
- `Conversation` wraps all messages and provides scroll functionality
- `Message` components render individual messages with role-based styling
- `Response` handles AI-generated text with copy functionality
- `Reasoning` displays AI thinking processes with expand/collapse
- `Sources` shows reference links with a trigger and content sections
- `Actions` provides per-message actions (copy, retry)

### AI Integration
- Mastra agents handle AI interactions with configurable models
- Streaming responses via AI SDK with reasoning and sources support
- Model selection dynamically configured through provider API
- File attachment support with base64 conversion for images and PDFs

## Development Commands

### Core Development
```bash
npm run dev          # Start development server with Turbopack
npm run build        # Build for production with Turbopack
npm run start        # Start production server
npm run lint         # Run ESLint
```

### Docker Deployment
```bash
docker build -t knowgen-agent .
docker run -p 7860:7860 knowgen-agent
```

## Configuration

### Environment Variables
Required for AI model functionality:
- `MODEL_SCOPE_BASE_URL` - ModelScope API base URL
- `MODEL_SCOPE_API_KEY` - ModelScope API key

### Next.js Configuration
- Output mode: `standalone` for containerized deployments
- React strict mode disabled
- ESLint ignored during builds
- Path aliases: `@/*` maps to `src/*`

### TypeScript Configuration
- Strict mode disabled for flexibility
- Target: ES2017
- Next.js plugin enabled for optimal development experience

## Model Provider System

The application uses a dynamic model provider system:
1. Models are fetched from `/api/models` endpoint
2. Providers are stored in Zustand state
3. Selected model is passed to chat API for each request
4. Mastra agent is configured with the chosen model dynamically

Current supported providers:
- ModelScope: GLM-4.6, DeepResearch-30B-A3B, DeepSeek-V3.2-Exp, Qwen3-VL

## File Attachment Handling

The chat supports file attachments with automatic processing:
- Images: Converted to base64 and displayed with Next.js Image component
- PDFs: Displayed in iframe elements
- Files are converted to base64 client-side before sending to API

## Development Notes

- The application uses client-side state management for model selection
- Chat messages are handled via AI SDK streaming with custom transport
- Components follow a hierarchical structure with controlled prop drilling
- UI components are built on Radix UI primitives with custom styling
- The project is configured for deployment with Docker standalone output