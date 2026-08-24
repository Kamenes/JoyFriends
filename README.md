# Joy Friends

### Turn every backyard visit into a friendship.

[![Product Experience](https://img.shields.io/badge/experience-interactive-007A5E)](showcase/Joy-Friends.mp4)
[![Node.js 20+](https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Mobile First](https://img.shields.io/badge/design-mobile--first-E8F2E9)](#experience)
[![AI Friends](https://img.shields.io/badge/AI-profile--aware-DCF66E)](#ai-friends)

Joy Friends is an AI-powered birdwatching companion that turns footage from a smart bird feeder into recognizable visitors, personal stories, live moments, and ongoing relationships. Instead of stopping at species identification, Joy Friends remembers frequent visitors, lets people name them, and gives every Bird Friend a distinct AI personality.

> Joy Friends 是一款面向智能观鸟器的 AI 陪伴应用。它不只识别鸟类，还会记住常来的鸟、建立档案、生成旅行故事，并让每一位 Bird Friend 成为可以长期对话的情感伙伴。

## See Joy Friends in action

[![Watch Joy Friends in action](docs/joy-friends-showcase-cover.png)](showcase/Joy-Friends.mp4)

**[▶ Watch the full product walkthrough](showcase/Joy-Friends.mp4)**

## Experience

- **Live backyard view** — open the feeder camera in an immersive, control-free live presentation.
- **Visitor recognition** — review the visual traits behind a match and confirm whether a bird is a returning visitor.
- **Species collection** — unlock North American species with field notes, traits, behavior, and visit history.
- **Bird Friend profiles** — name frequent visitors, browse their habits and recent visits, and meet JOJO's looping 3D digital avatar.
- **Today's Highlights** — watch AI-edited moments as real video and share memorable visits.
- **Joy Store** — explore bird food, smart feeders, care products, AI accessories, and Nikon bird-photography gear through complete product-detail flows.
- **Device and membership controls** — manage feeder settings, capture preferences, appearance, plans, and orders.

## AI Friends

AI Friends is the emotional center of the product. Each Bird Friend carries a separate profile and conversation history, so switching from JOJO to Ruby, Pip, or Sunny also switches the AI's identity, species knowledge, temperament, memories, and suggested topics.

The companion can:

- hold profile-aware, multi-turn conversations;
- answer in the language used by the visitor;
- tell gentle travel and backyard stories grounded in the selected bird's profile;
- explain species traits, habits, food, behavior, and migration without losing its personality;
- maintain an emotionally supportive tone without pretending to replace human relationships or professional advice.

The browser never receives the model credential. Chat requests go through the included local Node.js proxy, which reads secrets from `.env.local`.

## Run locally

### Requirements

- Node.js 20 or newer
- A current Chrome, Edge, or Safari browser

No dependency installation or build step is required.

```bash
git clone https://github.com/Kamenes/JoyFriends.git
cd JoyFriends
cp .env.example .env.local
node server.mjs
```

Then open [http://127.0.0.1:4888/](http://127.0.0.1:4888/).

You can also use the included one-click launchers:

- macOS: `Start Joy Friends.command`
- Windows: `Start Joy Friends.bat`

## Configure real AI chat

Add your own iFlytek MaaS configuration to `.env.local`:

```dotenv
XFYUN_MAAS_API_KEY=your-private-api-key
XFYUN_MAAS_BASE_URL=https://maas-api.cn-huabei-1.xf-yun.com/v2
XFYUN_MAAS_MODEL_ID=xopdeepseekv4flash0731
```

Never commit `.env.local`. It is intentionally ignored by Git. See [SECURITY.md](SECURITY.md) for the credential-handling rules used by this project.

## Architecture

```text
Mobile web client
  ├─ Apple-inspired interaction and responsive iPhone frame
  ├─ Local media: live loop, highlights, 3D avatar, product imagery
  ├─ Sanitized local app state and multi-turn chat history
  └─ /api/ai-friends/chat
       └─ Local Node.js proxy
            └─ iFlytek MaaS chat-completions API
```

Joy Friends is built with standards-based HTML, CSS, and JavaScript, plus a dependency-free Node.js server. Three.js modules used by the avatar experience are vendored for reliable offline startup.

## Validate the project

```bash
npm run check
```

This rebuilds the offline bundle, validates all JavaScript entry points, and runs the automated tests for profile-aware prompting, multi-turn chat, service behavior, and persisted-state safety.

## Repository guide

```text
assets/                    Bird, product, live, highlight, and 3D media
showcase/Joy-Friends.mp4   Full product walkthrough
test/                      Prompt, service, and state tests
ai-friends-prompt.mjs      Profile-aware companion prompt builder
server.mjs                 Static server and secure AI proxy
app.js / styles.css        Product interaction and visual system
LOCAL_DEPLOYMENT.md        macOS and Windows handoff instructions
PRODUCTION.md              Production-readiness notes
```

## Project status

Joy Friends is an interactive AI birdwatching product created for the 2026 JD Hackathon. The repository includes the complete mobile experience, working profile-aware AI Friends chat, local media experiences, product architecture, and documented integration boundaries for smart-feeder and commerce services.

If this idea makes you look at the birds outside your window a little differently, please **star the project**, share Joy Friends, or open an issue with your thoughts. 🐦
