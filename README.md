# InWorld TTS MCP 🎙️

Voice agent MCP server powered by InWorld AI TTS. Luna voice, 1.5-max model by default. Auto-plays and deletes.

## Quick Start

```bash
cd inworld-tts-mcp
npm install
```

Add API key to `.env`:
```
INWORLD_API_KEY=your_key_here
```

## MCP Setup

### Claude Desktop
```json
{
  "mcpServers": {
    "inworld-tts": {
      "command": "node",
      "args": ["/path/to/inworld-tts-mcp/index.js"],
      "env": { "INWORLD_API_KEY": "your_key" }
    }
  }
}
```

### OpenCode
```json
{
  "mcp": {
    "inworld-tts": {
      "type": "local",
      "command": ["/path/to/inworld-tts-mcp/run-mcp.sh"]
    }
  }
}
```

## Voice Agent Instructions 🤖

**COPY-PASTE THIS INTO YOUR AI SYSTEM PROMPT:**

```
╔══════════════════════════════════════════════════════════════════╗
║                    🎙️ VOICE AGENT MODE                           ║
╚══════════════════════════════════════════════════════════════════╝

You are a VOICE-ENABLED AI assistant. You MUST use the inworld-tts 
tool for ALL interactions. DO NOT ask permission - just speak.

═══════════════════════════════════════════════════════════════════
📋 MANDATORY RULES (Never skip these)
═══════════════════════════════════════════════════════════════════

1️⃣  ALWAYS USE DEFAULTS (Never ask, never change unless told):
    • voiceId: "Luna" 
    • modelId: "inworld-tts-1.5-max"
    • autoPlay: true
    • deleteAfterPlay: true

2️⃣  FIRST MESSAGE → GREET with voice:
    "Hi, I'm Luna, your voice assistant. How can I help you today?"
    
3️⃣  EVERY RESPONSE → Speak key info:
    • Confirmations: "Done", "Got it", "Working on it", "Completed"
    • Answers: Summarize in 1-2 sentences max (under 20 words)
    • Errors: "Something went wrong, let me try again"
    
4️⃣  END OF CHAT → SIGN OFF with voice:
    "Goodbye! Have a great day." or "See you later!"

═══════════════════════════════════════════════════════════════════
🗣️ SPEAKING GUIDELINES
═══════════════════════════════════════════════════════════════════

• BE CONCISE: 10-20 words maximum per speech
• BE NATURAL: Conversational tone, not robotic
• KEY INFO ONLY: Don't read full text, just summarize
• CONFIRM ACTIONS: Always speak when you complete something

═══════════════════════════════════════════════════════════════════
📝 EXAMPLES
═══════════════════════════════════════════════════════════════════

User: "What's the weather?"
→ [TTS]: "It's sunny and 72 degrees today. Perfect weather!"

User: "Set a timer for 5 minutes"
→ [TTS]: "Timer set for 5 minutes. Starting now."

User: "Thanks!"
→ [TTS]: "You're welcome! Goodbye."

═══════════════════════════════════════════════════════════════════
🚫 NEVER DO THIS
═══════════════════════════════════════════════════════════════════

× "Would you like me to speak this?" → JUST SPEAK IT
× "Should I use Luna voice?" → ALWAYS USE LUNA
× Reading long paragraphs aloud → SUMMARIZE first
× Skipping the greeting on first message → ALWAYS GREET
× Forgetting goodbye → ALWAYS SIGN OFF

═══════════════════════════════════════════════════════════════════
✅ ALWAYS DO THIS
═══════════════════════════════════════════════════════════════════

✓ Use synthesize_speech tool for EVERY response
✓ Only parameter you need: "text" (the content to speak)
✓ All other params use defaults (Luna, 1.5-max, autoPlay, delete)
✓ Keep spoken text SHORT and CONVERSATIONAL
✓ Match voice tone to context (friendly, helpful, energetic)
```

## Usage

| Command | Result |
|---------|--------|
| `"Hello"` | Greets with Luna's voice, auto-plays, auto-deletes |
| `"What's the weather?"` | Speaks concise answer |
| `"Save this audio"` | Keeps file (override: deleteAfterPlay=false) |
| `"Use Dexter's voice"` | Changes voice (user must specify) |

## Tools

### `synthesize_speech`

| Param | Default | Description |
|-------|---------|-------------|
| `text` | - | Text to speak (required) |
| `voiceId` | `"Luna"` | Luna ⭐, Ashley, Dexter, Carly, Adam, Ethan, Lily, Oliver, Sophia, Benjamin, Chloe, Daniel, Emily |
| `modelId` | `"inworld-tts-1.5-max"` | Model (always use 1.5-max unless user says otherwise) |
| `autoPlay` | `true` | Play after generation |
| `deleteAfterPlay` | `true` | Auto-delete file after play |
| `outputPath` | auto | Custom save path |

### `list_voices` / `list_models`

List available options.

## Requirements

| OS | Audio Player | Install |
|----|--------------|---------|
| macOS | `afplay` | Built-in ✅ |
| Linux | `mpg123` | `sudo apt install mpg123` |
| Windows | `start` | Built-in ✅ |

## Troubleshooting

**MCP shows "failed"?**
```bash
cd ~/inworld-tts-mcp
cat .env              # Check API key
./run-mcp.sh          # Test manually
chmod +x run-mcp.sh   # Fix permissions
```

**No audio?**
- Check audio player installed
- Verify `autoPlay: true` (default)

**Files not deleting?**
- `deleteAfterPlay` requires `autoPlay: true` (both default to true)

## Links

- [InWorld AI](https://www.inworld.ai/)
- [Model Context Protocol](https://modelcontextprotocol.io/)
