# SoundSphere

A full-stack music platform for streaming, uploading your own tracks, and listening with friends. It includes AI playlist generation, song identification and a live music news feed.

Built with the MERN stack (MongoDB, Express, React, Node.js), with Socket.IO for real-time chat and an Electron desktop shell.

<p align="center">
  <img src="docs/screenshots/home.png" alt="SoundSphere home page with the now playing card and quick actions" width="100%">
</p>

## Features

**Listening**
- Stream tracks with a persistent player: queue, shuffle, repeat, volume and seek
- A full-screen Now Playing view with lyrics, track comments and the queue
- **My Drive**: upload your own audio files. Title and artist are read from the file's tags when left blank
- Playlists, favorites and search across tracks, playlists and users

**AI tools** (Gemini, with OpenAI as an alternative)
- **AI Playlist**: describe a mood or moment and get a matching track list
- **Taste Analyzer**: a profile of your taste built from your favorites. It falls back to a local summary when no AI key is set
- **Song Identifier**: identifies an uploaded file from its embedded metadata and links it to tracks already in the library. Live microphone recognition is available through the AudD API
- The AI client tries a list of Gemini models in order, so a retired or overloaded model doesn't break the feature

**Culture Pulse**
- Live music news pulled from the RSS feeds of Pitchfork, Rolling Stone, Billboard and Consequence
- The server refreshes every 15 minutes, removes duplicate stories, sorts them into categories (music, new releases, awards, viral, drama, fashion), and pushes new stories to open clients over Socket.IO

**Social**
- Posts with attached tracks, following other users, and profile pages
- One-to-one real-time messaging (Socket.IO)
- Notifications

**Analytics**
- Listening time, plays, daily streak, a 7-day chart, and top artists and tracks, recorded as you listen

**Platform**
- JWT authentication with role-based admin pages for managing the shared library
- Light and dark themes, English and Simplified Chinese (i18next)
- Runs in the browser or as an Electron desktop app

## Screenshots

| Explore | Now Playing |
|---|---|
| ![Explore page with genre tiles](docs/screenshots/explore.png) | ![Now Playing view with lyrics, comments and queue tabs](docs/screenshots/now-playing.png) |

| AI Playlist | Culture Pulse |
|---|---|
| ![AI Playlist generating a workout playlist](docs/screenshots/ai-playlist.png) | ![Culture Pulse live music news feed](docs/screenshots/culture-pulse.png) |

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 18, Vite, Redux Toolkit with redux-persist, React Router, Tailwind CSS, Framer Motion, lucide-react, i18next |
| Backend | Node.js 20+, Express, Mongoose, Socket.IO, formidable (uploads), music-metadata, bcryptjs, jsonwebtoken |
| Database | MongoDB (Atlas or local) |
| External APIs | Google Gemini or OpenAI (AI features), AudD (optional audio recognition), public RSS feeds |
| Desktop | Electron |

## Architecture

```
React (Vite) ──REST (axios + JWT)──▶ Express API ──▶ MongoDB
     ▲                                  │
     └──────── Socket.IO ◀──────────────┤  chat messages, breaking news
                                        ├──▶ Gemini / OpenAI   (AI playlist, taste profile)
                                        ├──▶ AudD              (audio recognition, optional)
                                        └──▶ RSS feeds         (Culture Pulse, every 15 min)
```

- Uploaded audio and images are stored by the backend in `Backend/public/` and served as static files.
- Player, queue and login state persist in the browser through redux-persist. Listening stats are stored on the device.

## Getting started

**Requirements:** Node.js 20 or newer, and a MongoDB database (local, or a free MongoDB Atlas cluster).

```bash
git clone https://github.com/utkarsh-sohane/SoundSphere.git
cd SoundSphere
```

**Backend**

```bash
cd Backend
cp .env.example .env      # then fill in MONGO_URI and JWT_SECRET_KEY
npm install
node app.js               # http://localhost:8000
```

**Frontend** (in a second terminal)

```bash
cd Frontend
cp .env.example .env.local
npm install
npm run dev               # http://localhost:5173
```

**Desktop app (optional).** With the frontend dev server running:

```bash
cd Frontend
npx electron .
```

To manage the shared library, set a user's `role` to `admin` in the `users` collection. Admins get the Manage tracks page.

## Environment variables

**Backend/.env**

| Variable | Required | Purpose |
|---|---|---|
| `MONGO_URI` | Yes | MongoDB connection string |
| `JWT_SECRET_KEY` | Yes | Secret used to sign login tokens |
| `PORT` | No | API port, defaults to `8000` |
| `CLIENT_ORIGIN` | In production | Deployed frontend URL(s), comma-separated. Localhost ports are always allowed |
| `GEMINI_API_KEY` | No | Enables AI Playlist and the AI Taste Analyzer. Free key from [Google AI Studio](https://aistudio.google.com/app/apikey) |
| `GEMINI_MODEL` | No | Model to try first |
| `OPENAI_API_KEY` | No | Alternative AI provider |
| `AUDD_API_TOKEN` | No | Microphone song recognition via [AudD](https://audd.io) |

**Frontend/.env.local**

| Variable | Purpose |
|---|---|
| `VITE_SERVER_URL` | Backend URL without a trailing slash, for example `http://localhost:8000` |

Without AI keys, the app still runs: AI Playlist shows a sample list and Taste Analyzer uses a local summary.

## Deployment

- **Backend:** any Node host, such as Render or Railway. Set the root directory to `Backend`, the start command to `node app.js`, and add the variables above, including `CLIENT_ORIGIN`.
- **Frontend:** Vercel or Netlify. Set the root directory to `Frontend` and set `VITE_SERVER_URL` to the backend URL. `Frontend/vercel.json` lets page refreshes work on any route.
- Uploads are written to the server's disk, so use a host with persistent storage if uploaded files must survive restarts.

## API overview

All routes are prefixed with `/api`. Routes marked 🔒 need an `Authorization: Bearer <token>` header.

| Area | Endpoints |
|---|---|
| Auth | `POST /login`, `POST /users` (register), `PUT /users` 🔒 (update profile) |
| Users 🔒 | `GET /users/:id`, `GET /users/:id/playlists`, `GET /users/:id/favorites`, `POST`/`DELETE /users/:id/follow` |
| Tracks | `GET /tracks/:id?`, `GET /tracks/:id/comments`, `POST /tracks/:id/comments` 🔒 |
| Favorites 🔒 | `GET /favorites/:trackId`, `POST /favorites/:trackId`, `DELETE /favorites/:trackId` |
| Playlists 🔒 | `GET /playlists/:id`, `POST /playlists`, `PUT /playlists/:id`, `DELETE /playlists/:id`, `POST /playlists/:id/tracks` |
| Drive 🔒 | `GET /drive`, `POST /drive`, `PUT /drive/:id`, `DELETE /drive/:id` |
| Posts 🔒 | `GET /posts`, `POST /posts`, `DELETE /posts/:id` |
| Messages 🔒 | `GET /messages`, `GET /messages/:userId`, `GET /messages/notifications`, and Socket.IO `privateMessage` events |
| AI 🔒 | `POST /ai/generate-playlist`, `POST /ai/analyze-taste`, `POST /ai/identify-song` |
| Culture | `GET /culture/news`, `POST /culture/refresh` 🔒 |
| Search | `GET /search?q=` |

## Project structure

```
SoundSphere/
├── Backend/
│   ├── app.js            Express + Socket.IO server
│   ├── models/           Mongoose schemas (User, Track, UserTrack, Playlist, Post, Comment, Message, CultureNews)
│   ├── routes/           REST endpoints
│   └── utils/            auth, uploads, AI client, news feed, socket helpers
└── Frontend/
    ├── main.js           Electron entry
    └── src/
        ├── components/   player, sidebar, forms, shared UI
        ├── pages/        one file per route
        ├── redux/        player, queue and user state
        └── utils/        listening stats, genres, helpers
```

## License

[MIT](LICENSE) © 2026 Utkarsh Sohane
