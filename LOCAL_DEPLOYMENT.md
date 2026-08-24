# Joy Friends Local Deployment

This package runs entirely on the computer where it is installed. After startup, open:

`http://127.0.0.1:4888/`

## Requirements

- Node.js 20 or newer: https://nodejs.org/
- A current Chrome, Edge, or Safari browser

No `npm install` is required. All UI assets and runtime files are included.

## Real AI Friends chat

This private handoff package includes a configured `.env.local`, so real AI Friends chat works after startup.

Treat the ZIP and `.env.local` as confidential: anyone who receives them can use the configured model credential and consume its quota. Do not upload this package to a public repository, public cloud drive, or public website. If it is shared beyond the intended recipient, rotate the credential immediately.

If `.env.local` is removed, copy `.env.example` to `.env.local` and add a valid iFlytek MaaS API key.

## macOS

1. Unzip the package.
2. Double-click `Start Joy Friends.command`.
3. If macOS blocks it, Control-click the file, choose **Open**, then confirm.
4. Keep the Terminal window open while using Joy Friends.

You can also start it from Terminal:

```sh
cd "path/to/JoyFriends"
npm run dev
```

## Windows

1. Extract the ZIP file completely.
2. Double-click `Start Joy Friends.bat`.
3. Keep the Command Prompt window open while using Joy Friends.

You can also start it from Command Prompt:

```bat
cd "path\to\JoyFriends"
npm run dev
```

## Stop the local service

Close the Terminal or Command Prompt window, or press `Ctrl+C` in that window.

## Troubleshooting

- **Node.js is missing:** install the current Node.js LTS release, then run the starter again.
- **Port 4888 is already in use:** close the other Joy Friends server window, then try again.
- **AI Friends says it is not configured:** verify that `.env.local` exists next to `server.mjs` and that the API key is valid.
- **Another computer cannot open `127.0.0.1`:** this address is local to each computer. Install and start this package separately on that computer.
