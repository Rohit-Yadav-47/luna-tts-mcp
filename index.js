#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

// InWorld TTS API configuration
const INWORLD_API_BASE = 'https://api.inworld.ai/tts/v1';

// Available voices (common InWorld voices)
const AVAILABLE_VOICES = [
  'Luna', 'Ashley', 'Dexter', 'Carly', 'Adam', 
  'Ethan', 'Lily', 'Oliver', 'Sophia',
  'Benjamin', 'Chloe', 'Daniel', 'Emily'
];

// Available models
const AVAILABLE_MODELS = [
  'inworld-tts-1.5-max',
  'inworld-tts-1.0'
];

class InWorldTTSMCP {
  constructor() {
    this.apiKey = process.env.INWORLD_API_KEY;
    
    if (!this.apiKey) {
      console.error('Error: INWORLD_API_KEY environment variable is required');
      console.error('Please set it in your shell profile or before running OpenCode:');
      console.error('  export INWORLD_API_KEY="your_api_key_here"');
      process.exit(1);
    }

    this.server = new Server(
      {
        name: 'inworld-tts-mcp',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupToolHandlers();
    
    // Error handling
    this.server.onerror = (error) => console.error('[MCP Error]', error);
    process.on('SIGINT', async () => {
      await this.server.close();
      process.exit(0);
    });
  }

  setupToolHandlers() {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: 'synthesize_speech',
            description: 'Convert text to speech using InWorld AI TTS API',
            inputSchema: {
              type: 'object',
              properties: {
                text: {
                  type: 'string',
                  description: 'The text to convert to speech (max 5000 characters)',
                },
                voiceId: {
                  type: 'string',
                  description: `Voice ID to use. Available: ${AVAILABLE_VOICES.join(', ')}`,
                  enum: AVAILABLE_VOICES,
                  default: 'Luna',
                },
                modelId: {
                  type: 'string',
                  description: `TTS model to use. Available: ${AVAILABLE_MODELS.join(', ')}`,
                  enum: AVAILABLE_MODELS,
                  default: 'inworld-tts-1.5-max',
                },
                outputFormat: {
                  type: 'string',
                  description: 'Output audio format',
                  enum: ['mp3', 'wav', 'ogg'],
                  default: 'mp3',
                },
                outputPath: {
                  type: 'string',
                  description: 'Path to save the audio file (optional, defaults to timestamped filename)',
                },
                autoPlay: {
                  type: 'boolean',
                  description: 'Automatically play the audio after generation (macOS: afplay, Linux: mpg123/aplay)',
                  default: true,
                },
                deleteAfterPlay: {
                  type: 'boolean',
                  description: 'Delete the audio file after playing (only works when autoPlay is true)',
                  default: true,
                },
              },
              required: ['text'],
            },
          },
          {
            name: 'list_voices',
            description: 'Get list of available voices for InWorld TTS',
            inputSchema: {
              type: 'object',
              properties: {},
            },
          },
          {
            name: 'list_models',
            description: 'Get list of available TTS models',
            inputSchema: {
              type: 'object',
              properties: {},
            },
          },
        ],
      };
    });

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case 'synthesize_speech':
            return await this.synthesizeSpeech(args);
          case 'list_voices':
            return this.listVoices();
          case 'list_models':
            return this.listModels();
          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `Error: ${error.message}`,
            },
          ],
          isError: true,
        };
      }
    });
  }

  async synthesizeSpeech({ text, voiceId = 'Luna', modelId = 'inworld-tts-1.5-max', outputFormat = 'mp3', outputPath, autoPlay = true, deleteAfterPlay = true }) {
    // Validate input
    if (!text || text.trim().length === 0) {
      throw new Error('Text is required');
    }

    if (text.length > 5000) {
      throw new Error('Text exceeds maximum length of 5000 characters');
    }

    // Prepare request
    const requestBody = {
      text: text.trim(),
      voiceId,
      modelId,
    };

    // Call InWorld API
    const response = await fetch(`${INWORLD_API_BASE}/voice`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API Error (${response.status}): ${errorText}`);
    }

    const data = await response.json();

    if (!data.audioContent) {
      throw new Error('No audio content received from API');
    }

    // Determine output path
    const fs = await import('fs');
    const path = await import('path');
    
    const finalOutputPath = outputPath || `inworld_tts_${Date.now()}.${outputFormat}`;
    const resolvedPath = path.resolve(finalOutputPath);

    // Decode base64 and save
    const audioBuffer = Buffer.from(data.audioContent, 'base64');
    await fs.promises.writeFile(resolvedPath, audioBuffer);

    // Get file stats
    const stats = await fs.promises.stat(resolvedPath);
    const fileSizeKB = (stats.size / 1024).toFixed(2);

    // Auto-play if requested
    let playStatus = '';
    if (autoPlay) {
      const { exec } = await import('child_process');
      const { promisify } = await import('util');
      const execAsync = promisify(exec);
      
      // Determine audio player based on platform
      const platform = process.platform;
      let playCommand;
      
      if (platform === 'darwin') {
        // macOS
        playCommand = `afplay "${resolvedPath}"`;
      } else if (platform === 'linux') {
        // Linux - try mpg123 first, then aplay
        playCommand = `mpg123 "${resolvedPath}" 2>/dev/null || aplay "${resolvedPath}"`;
      } else if (platform === 'win32') {
        // Windows
        playCommand = `start "" "${resolvedPath}"`;
      }
      
      if (playCommand) {
        try {
          await execAsync(playCommand);
          playStatus = '\n▶️  Auto-played successfully';
          
          // Delete file after playing if requested
          if (deleteAfterPlay) {
            try {
              await fs.promises.unlink(resolvedPath);
              playStatus += '\n🗑️  File deleted after playback';
            } catch (deleteError) {
              playStatus += `\n⚠️  Failed to delete file: ${deleteError.message}`;
            }
          }
        } catch (playError) {
          playStatus = `\n⚠️  Auto-play failed: ${playError.message}`;
        }
      } else {
        playStatus = '\n⚠️  Auto-play not supported on this platform';
      }
    }

    // Build status message
    const fileStatus = autoPlay && deleteAfterPlay 
      ? '🗑️  File deleted after playback' 
      : `📁 Saved to: ${resolvedPath}`;

    return {
      content: [
        {
          type: 'text',
          text: `✅ Speech synthesized successfully!

📝 Text: "${text.substring(0, 100)}${text.length > 100 ? '...' : ''}"
🎙️ Voice: ${voiceId}
🤖 Model: ${modelId}
${fileStatus}
📊 File size: ${fileSizeKB} KB
🔊 Audio duration: ${data.audioDurationMs ? (data.audioDurationMs / 1000).toFixed(2) + 's' : 'N/A'}${playStatus}`,
        },
      ],
    };
  }

  listVoices() {
    const voiceList = AVAILABLE_VOICES.map(v => v === 'Luna' ? `- ${v} ⭐ (default)` : `- ${v}`).join('\n');
    return {
      content: [
        {
          type: 'text',
          text: `Available InWorld TTS Voices:\n\n${voiceList}\n\nDefault: Luna ⭐`,
        },
      ],
    };
  }

  listModels() {
    const modelList = AVAILABLE_MODELS.map(m => `- ${m}`).join('\n');
    return {
      content: [
        {
          type: 'text',
          text: `Available InWorld TTS Models:\n\n${modelList}\n\nRecommended: inworld-tts-1.5-max (highest quality)`,
        },
      ],
    };
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('InWorld TTS MCP server running on stdio');
  }
}

// Run the server
const server = new InWorldTTSMCP();
server.run().catch(console.error);
