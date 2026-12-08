# Classroom Feud

This project has static HTML, CSS, and browser JavaScript, plus a small Node.js API that stores room state in `rooms/`.

## Run locally

1. Run `node server.js` from this folder.
2. Open `http://localhost:8000`.

## Publish with GitHub Pages and Render

GitHub Pages serves the pages but cannot run the API. Deploy the API as a Render web service using the included `render.yaml` blueprint, then:

1. Copy the service URL from Render, such as `https://classroom-feud-api.onrender.com`.
2. Replace `https://YOUR-SERVICE.onrender.com` in `api-config.js` with that URL.
3. Commit and push the change so GitHub Pages republishes the site.
4. Open the GitHub Pages homepage, choose **Host a game**, and launch the room.

Free Render services can take a little while to wake after being idle. Room data is stored on the service filesystem, so it can be cleared when the service restarts or redeploys. Rooms are intended for a live game session.
