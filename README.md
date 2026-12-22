# Real-Time Multiplayer Chess Platform

A full-stack, real-time chess platform built with React, Node.js/Express, PostgreSQL and Socket.io. Players register, verify their email, queue for a match and play live against other players, with ELO ratings, game history and friends.

## Live Demo

**[mp-chess.onrender.com](https://mp-chess.onrender.com)**

> ⏳ **The first load can take about a minute.** The app runs on a free hosting plan that goes to sleep when nobody is using it, and the first visit wakes it up. After that it responds normally.

### Demo accounts

Both accounts are already verified and have a match history against each other, so you can skip registration:

| Username | Email (login) | Password |
| -------- | ------------------- | ---------- |
| demo1 | `demo1@example.com` | `12345678` |
| demo2 | `demo2@example.com` | `12345678` |

These accounts are shared, so their details can't be changed and they can't be deleted.

**To play a live game:** log in as `demo1` in a normal window and as `demo2` in a private (incognito) window or another browser, choose the **same time control** in both, and press **Play Game**. The two accounts are matched into a game against each other.

> **Status:** work in progress. Authentication, email verification, matchmaking with time controls, live gameplay (with chat and spectating), Elo ratings, match history, notifications, player search and friends work.

## Features

- **Authentication**: registration and login, bcrypt password hashing, short-lived JWT access tokens (30 min) and refresh tokens (14 days) stored in an HTTP-only cookie, with rotation on refresh. Logging out deletes the refresh token on the server and clears the cookie.
- **Email verification**: an activation link is sent by email, through Brevo's HTTP API in production and Gmail (Nodemailer) in local development. Tokens expire after 1 hour, and an hourly cron job removes expired tokens.
- **Account management** (API only, no UI yet): users can change their username, email or password, and delete their account. Changing the email or password and deleting the account need the current password, and a new email has to be verified again. Deleting an account removes its session, friendships and notifications; finished games stay in the opponents' history without the deleted player.
- **Authenticated WebSockets**: the Socket.io middleware checks the refresh-token cookie against the database and only accepts users who have verified their email.
- **Matchmaking**: a queue-based system that pairs two waiting players into a private game room. Players pick a time control (1+0, 3+0, 3+2, 5+0, 10+0, 15+10) and are only matched with players who chose the same one. If the same user queues from several tabs, only the newest connection stays in the queue.
- **Chess clocks**: each player's clock runs on their turn and gets the increment after each move. The server stores each side's remaining time and when the current turn started, and schedules a single timeout instead of ticking every second. Running out of time loses. Each side must make its first move within 1 minute, otherwise the game is aborted.
- **One game at a time**: while you're playing, the home page shows a "Game in progress" banner with a button to return, and Play Game takes you back to that game. The server also refuses to queue a player who is already in a live game.
- **Live gameplay**: moves are validated on the server with `chess.js` and sent to everyone in the game room. Checkmate and draws (stalemate, insufficient material, threefold repetition, 50-move rule) end the game and save it to the database.
- **Resign and draw offers**: a player can resign (after confirming) or offer a draw. The opponent accepts or declines. An offer is cancelled when the player who made it moves, and after a decline that player can offer again only after their next move.
- **Leaving a game**: if a player disconnects or leaves the game page, they have 60 seconds to return, and their opponent sees a countdown. When time runs out, the player who left loses. If both players are gone, the game is a draw. If no moves were made, the game is aborted.
- **Reconnect and spectating**: after a page reload, the client asks the server for the current game state. Other logged-in users with a verified email can open `/game/:gameID` to watch a game live and chat as Spectator. Logged-out users are sent to login and brought back to the game afterwards. If the server rejects an expired session, the client refreshes it once and logs out if that fails.
- **In-game chat**: chat in the game room, with each message labelled White, Black or Spectator.
- **Game page UI**: move history, a board flip button, a result summary and read-only replay of finished games. Clicking a move in the history shows the board after that move; a new move in a live game brings the board back to the latest position.
- **Sounds**: moves, captures and castling each have a sound, and the end of a game plays a notification. Opening or reloading a game is silent.
- **Drag and drop**: pieces can be dragged (mouse or touch) or moved by clicking a piece and then a square. Starting a drag highlights the piece's legal moves, the piece follows the pointer and leaves its square empty, and dropping on an illegal square puts it back.
- **Pawn promotion**: when a pawn reaches the last rank, the player picks a queen, rook, bishop or knight. Clicking outside the picker or pressing Esc cancels the move.
- **Elo ratings per category**: each player has a Bullet, Blitz and Rapid rating (starting at 800). A time control's category is based on its estimated length (`initial + 40 × increment`): under 3 min is Bullet, under 8 min is Blitz, the rest is Rapid. After a win, loss or draw, both ratings change by the standard Elo formula with K = 32; aborted games aren't rated. The game and both new ratings are saved in one database transaction, and each game stores both players' ratings before and after. The summary window shows each player's rating change.
- **Match history**: the home and profile pages list a player's finished games, 5 at a time with a "Show more" button: both players with their ratings and rating changes, the result (W / L / D), the number of moves and the date. Clicking a game opens its replay.
- **Notifications**: each notification is saved as a row for its recipient, with a `type` and JSON `data` instead of ready-made text, so the client decides how to show it. After saving, the service fires an internal event; the socket layer listens for it and pushes the notification to the recipient's personal room (`user:<id>`), which every tab of that user joins on connect. Offline users get it from the REST API on their next load. Users can only read and mark their own notifications. In the header, a bell shows the unread count and opens a dropdown that loads the latest 50 notifications and adds new ones live. Opening a notification marks it as read, and there's a "Mark all as read" button. Both update the UI right away and roll back if the request fails.
- **Player profile links**: player names on the game page and in match history link to their profiles.
- **Privacy Policy and Terms of Service**: public pages at `/privacy` and `/terms`, linked in the footer and under the registration form.
- **Player search**: search players by part of their username (3–20 characters, letters, numbers and `_`). Each result links to the profile and shows your friendship with that player.
- **Friends**: send a friend request from a profile or a search result; the other player can accept or decline it, the sender can cancel it, and either friend can remove the other. A pair of users has at most one friendship row, whoever sent it, and sending a request to someone who already asked you accepts theirs. The Friends page lists incoming requests, sent requests and friends (with their Blitz rating). Requests and acceptances send `friend_request` / `friend_accepted` notifications, and friend requests can be accepted or declined right from the notification. When a request is answered or cancelled, its notification is deleted and disappears from open tabs. Every change sends `friendship:changed` to both users, so the Friends page and profiles update live. Each profile also lists that player's friends.

## Tech Stack

| Layer    | Technologies                                                                 |
| -------- | ---------------------------------------------------------------------------- |
| Frontend | React 19, Vite, React Router, Tailwind CSS v4, Axios, socket.io-client, chess.js, react-dnd (HTML5 + touch backends) |
| Backend  | Node.js (ES modules), Express 5, Socket.io, pg-promise, chess.js, node-cron |
| Auth     | jsonwebtoken, bcrypt, cookie-parser                                          |
| Database | PostgreSQL                                                                   |
| Email    | Brevo HTTP API (production), Nodemailer with Gmail SMTP (development)        |
| Hosting  | Render (app), Neon (PostgreSQL)                                              |

## Project Structure

```
chess-app/
├── backend/
│   ├── config/        # Time controls, notification types and demo accounts
│   ├── controllers/   # Express route handlers
│   ├── db/            # pg-promise connection, db-schema.sql and migrations
│   ├── dtos/          # Data shapes sent to the client
│   ├── events/        # Shared EventEmitter between services and the socket layer
│   ├── jobs/          # Cron jobs (expired token cleanup)
│   ├── middleware/    # Request validation, HTTP + socket auth
│   ├── routes/        # REST API routes (mounted at /api)
│   ├── services/      # Business logic (users, tokens, email, games, matchmaking, notifications, friendships)
│   ├── socket/        # Socket.io event handlers (matchmaking, game, chat)
│   ├── store/         # In-memory store of active games
│   ├── utils/         # Nodemailer transporter
│   └── index.js       # App entry point
└── frontend/
    └── src/
        ├── api/       # Axios instance (auto refresh on 401) + auth service
        ├── components/
        ├── context/   # AuthContext, SocketContext, ChessContext (game state), NotificationContext
        ├── features/  # authentication forms, chess board, move history, friendships
        ├── hooks/
        ├── layout/
        └── pages/
```

## Getting Started

### Prerequisites

- Node.js v20.19+ or v22.12+ (required by Vite 8)
- PostgreSQL
- A Gmail account with an [App Password](https://support.google.com/accounts/answer/185833), for sending verification emails

### 1. Clone and install

```bash
git clone <repo-url>
cd chess-app

cd backend && npm install
cd ../frontend && npm install
```

### 2. Create the database

```bash
createdb chess_app
psql -d chess_app -f backend/db/db-schema.sql
```

### 3. Configure environment variables

Create `backend/.env` ([backend/.env.example](backend/.env.example) lists every variable with an explanation):

```env
PORT=3000
CLIENT_URL=http://localhost:5173

# PostgreSQL
DB_USER=postgres
DB_PASS=your_password
DB_HOST=localhost
DB_PORT=5432
DB_NAME=chess_app

# JWT (use long random strings)
JWT_ACCESS_SECRET=change_me
JWT_REFRESH_SECRET=change_me_too

# bcrypt cost factor (optional, defaults to 12)
SALT_ROUNDS=12

# Gmail App Password for the sender account set in backend/utils/email.js
GOOGLE_APP_PASS=xxxx xxxx xxxx xxxx
```

`CLIENT_URL` is used to build the email activation link (`<CLIENT_URL>/activation/<token>`). The sender address is set in [backend/utils/email.js](backend/utils/email.js). Change it if you use your own Gmail account.

> `.env` files are git-ignored. Never commit real secrets.

### 4. Run in development

In two terminals:

```bash
# Terminal 1: API + WebSocket server on http://localhost:3000
cd backend
npm run dev

# Terminal 2: Vite dev server on http://localhost:5173
cd frontend
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` and `/socket.io` to the backend on port 3000, so the browser sees a single origin, as in production.

### Deployment

The live demo runs as a single Render web service: Express serves the API, the WebSocket server and the built React app from one domain, so the refresh-token cookie works without cross-site settings. The database is on Neon.

- **Build command:** `cd frontend && npm ci --include=dev && npm run build && cd ../backend && npm ci`
- **Start command:** `cd backend && node index.js`
- **Environment variables:** `NODE_ENV=production`, `DATABASE_URL` (Neon connection string), `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL` (the site's URL, without a trailing slash), `SALT_ROUNDS`, `BREVO_API_KEY` and `EMAIL_FROM` (a sender verified in Brevo). Render's free plan blocks SMTP, which is why production email goes through Brevo's HTTP API.
- **Database:** run `backend/db/db-schema.sql` once on the new database.

> The frontend origin (`http://localhost:5173`) and the API URL (`http://localhost:3000`) are currently hard-coded in [backend/index.js](backend/index.js), [frontend/src/api/axios.js](frontend/src/api/axios.js) and [frontend/src/context/SocketContext.jsx](frontend/src/context/SocketContext.jsx). If you change ports, update them there too.

## Scripts

| Location    | Command           | Description                       |
| ----------- | ----------------- | --------------------------------- |
| `backend/`  | `npm run dev`     | Start the server with nodemon     |
| `backend/`  | `npm start`       | Start the server with node        |
| `frontend/` | `npm run dev`     | Start the Vite dev server         |
| `frontend/` | `npm run build`   | Make a production build in `dist/` |
| `frontend/` | `npm run preview` | Serve the production build        |
| `frontend/` | `npm run lint`    | Run ESLint                        |

## Testing

Both apps use [Vitest](https://vitest.dev).

```bash
cd backend && npm test        # unit + integration (needs PostgreSQL running)
cd backend && npm run test:unit   # game logic and Elo only, no database
cd frontend && npm test       # React components (jsdom + Testing Library)
```

- **Backend unit tests** (`backend/tests/unit`): game rules, clocks, first-move and leave timeouts, resign and draw offers, and Elo, with fake timers and a stubbed database.
- **Backend integration tests** (`backend/tests/integration`): a real Socket.io server and clients (auth, matchmaking, full games, spectators, chat, leaving), the HTTP game routes, saving games and ratings to PostgreSQL (including the transaction), updating and deleting accounts, and the friendship routes: requests, accepting, declining, cancelling, unfriending, notifications, friendship status in search and profiles, and the live socket events.
- **Frontend tests** (`frontend/src/**/*.test.jsx`): board, promotion, clocks, game controls, the summary window and the game context.

The integration tests use a separate database, `chessMP_test` (set `TEST_DB_NAME` to change it). It is created if it's missing and rebuilt from `db-schema.sql` on every run, so your dev database is never touched. The setup refuses to run against a database whose name doesn't end in `_test`.

## API Reference

All routes are prefixed with `/api`.

| Method | Route                 | Auth           | Description                                     |
| ------ | --------------------- | -------------- | ----------------------------------------------- |
| POST   | `/register`           | none           | Create an account and send the activation email |
| POST   | `/login`              | none           | Log in; returns an access token and sets the refresh cookie |
| POST   | `/activate/:link`     | none           | Verify the email with an activation token       |
| POST   | `/refresh`            | refresh cookie | Rotate tokens; returns a new access token        |
| POST   | `/logout`             | refresh cookie | End the session: deletes its refresh token and clears the cookie; 204, also without a cookie |
| POST   | `/resend-activation`  | Bearer token   | Send a new activation email                     |
| GET    | `/game/:gameID`       | none           | Get a game and both players                     |
| GET    | `/active-game`        | Bearer token   | The game you're playing right now: `{ activeGame: { id, timeControl, color, opponent } }`, or `{ activeGame: null }` |
| GET    | `/user/:id`           | Bearer token   | Get a profile with `ratings` (`{ bullet, blitz, rapid }`, each `{ rating, games }`), stats `{ games_played, wins, losses, draws }` and `friendship` (see below, `null` on your own profile); `email` and `is_activated` only on your own profile |
| GET    | `/users`              | Bearer token   | Search players: `{ users: [{ id, username, friendship }] }`. Query: `username` (3–20 characters, letters, numbers and `_`), `limit` (1–20, default 10) |
| GET    | `/recent-matches/:id` | Bearer token   | A user's finished games, newest first. Query: `limit` (1–50, default 5), `offset` (default 0) |
| PUT    | `/user/:id`           | Bearer token   | Update your own account. Body: any of `username`, `email`, `newPassword`; `currentPassword` is required to change the email or password. Returns `{ access, user }` and sets a new refresh cookie, which ends sessions on other devices. A new email must be verified again. 403 for a wrong password, someone else's account or a demo account, 409 if the username or email is taken, or for an email change during a live game |
| DELETE | `/user/:id`           | Bearer token   | Delete your own account. Body: `{ password }`. 204; finished games stay in the opponents' history without the deleted player. 403 as above, 409 during a live game |
| GET    | `/notifications/:limit?` | Bearer token | Your notifications, newest first: `{ notifications: [...] }`. `limit` is optional (1–50, default 10) |
| GET    | `/notifications/unread-count` | Bearer token | `{ unreadCount }` |
| POST   | `/notifications/read/:notificationID` | Bearer token | Mark one of your notifications as read: 204, or 404 if it doesn't exist or isn't yours |
| POST   | `/notifications/read-all` | Bearer token | Mark all your notifications as read: 204 |
| GET    | `/user/:id/friends`   | Bearer token   | A player's friends, sorted by username: `{ friends: [{ id, username, blitz }] }`; 404 if the user doesn't exist |
| GET    | `/friendships`        | Bearer token   | `{ incoming, outgoing, friends }`, newest first; each item is `{ friendshipID, user: { id, username, blitz }, createdAt }` |
| POST   | `/friendships`        | Bearer token   | Send a friend request. Body: `{ recipientID }`. 201 with `{ id, status, created_at }` (`accepted` if they had already asked you); 400 for yourself or an invalid ID, 404 if the user doesn't exist, 409 if a request is pending or you're already friends |
| POST   | `/friendships/:friendshipID/accept` | Bearer token | Accept a request sent to you: 204, or 404 |
| DELETE | `/friendships/:friendshipID` | Bearer token | Decline a request (recipient), cancel it (sender) or unfriend (either friend): 204, or 404 if it doesn't exist or isn't yours |

A notification looks like `{ id, user_id, type, data, read_at, created_at }`. `read_at` is `null` while unread. `type` is one of the values in [backend/config/notificationTypes.js](backend/config/notificationTypes.js). Friend notifications have `data` `{ fromUserID, fromUsername, friendshipID }`.

`friendship` in search results and profiles is your relation to that player: `null`, or `{ id, status }` where `id` is the friendship ID and `status` is `friends`, `incoming` (they sent you a request) or `outgoing` (you sent them one).

Protected routes expect an `Authorization: Bearer <accessToken>` header. The frontend Axios instance adds it automatically and calls `/refresh` again when it gets a 401.

## Socket Events

Socket connections are authenticated with the `refreshToken` cookie, so the client must connect with `withCredentials: true`. Only users who have verified their email can connect.

| Direction       | Event                    | Payload                            |
| --------------- | ------------------------ | ---------------------------------- |
| client → server | `matchmaking:start`      | `timeControl`, e.g. `"3+2"`        |
| client → server | `matchmaking:cancel`     | none                               |
| server → client | `matchmaking:queued`     | `{ status, totalPlayers }`         |
| server → client | `matchmaking:matchFound` | `{ game, whitePlayer, blackPlayer }` |
| server → client | `matchmaking:cancelled`  | none (you queued from another tab) |
| server → client | `matchmaking:activeGame` | `{ gameID }`: you're already playing, so you're sent back to that game instead of being queued |
| client → server | `game:sync-state`        | `gameID`: joins the room as a player or spectator |
| client → server | `game:move`              | `gameID, from, to, promotion?` (e.g. `"e2", "e4"`; `promotion` is `"q"`, `"r"`, `"b"` or `"n"` for a pawn reaching the last rank, defaults to `"q"`) |
| client → server | `game:resign`            | `gameID` |
| client → server | `game:offer-draw`        | `gameID` (offering while the opponent's offer is pending accepts it) |
| client → server | `game:respond-draw`      | `gameID, accept` (`true` / `false`) |
| client → server | `game:leave`             | `gameID`: sent when the game page closes; starts the 60s timer for players |
| client → server | `game:sent-message`      | `{ gameID, text }`: the server adds author, role and timestamp |
| server → client | `game:updated`           | `{ game, whitePlayer, blackPlayer, messages, drawOffer, drawBlocked, leftPlayers, clock }` (`leftPlayers` maps a user ID to the time its timeout ends; `clock` is `{ timeControl, white, black, turn, running, firstMoveMs }` with times in milliseconds) |
| server → client | `notification:new`       | the saved notification, sent to every open tab of its recipient |
| server → client | `notification:removed`   | `{ id }`: a friend request notification was deleted because the request was answered or cancelled |
| server → client | `friendship:changed`     | `{ friendshipID }`: sent to both users when a request is sent, accepted, declined or cancelled, or a friend is removed |

Active games are kept in memory ([backend/store/game.store.js](backend/store/game.store.js)) and written to the `games` table when they start and finish. Games still in progress are lost if the server restarts.

## Database

The schema is in [backend/db/db-schema.sql](backend/db/db-schema.sql):

- `users`: account details, activation flag and one rating per category: `elo_bullet`, `elo_blitz`, `elo_rapid` (default 800)
- `activation_tokens`: email verification tokens (1-hour expiry)
- `tokens`: one refresh token per user
- `friendships`: `sender_id`, `recipient_id`, `status` (`pending` / `accepted`; a declined or cancelled request is deleted) and `created_at`, with one row per pair of users
- `games`: players, status, result/draw reason, move list, current FEN, time-control fields, `rating_category`, each player's rating before and after the game, and `ended_at`
- `notifications`: one row per recipient with `type`, JSON `data`, `read_at` (`NULL` while unread) and `created_at`

Changes to an existing database are in [backend/db/migrations/](backend/db/migrations/). Run each file once, in order, for example in pgAdmin's Query Tool. A new database created from `db-schema.sql` doesn't need them.

## License

ISC
