# Maa Calling in a container.
#
#   docker build -t maa-calling .
#   docker run -p 3000:3000 maa-calling
#
# With no settings it runs like a fresh clone: the made-up sample family, kept
# in files inside the container, in mock mode, so no key is needed and nothing
# is spent. For the real APIs, pass your own settings when you run it:
#
#   docker run -p 3000:3000 --env-file .env.local maa-calling
#
# No .env file is ever copied into the image (see .dockerignore).

FROM node:22-slim

WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# Dependencies first, so a change to the code does not install them again.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# The build reads no key: it runs in mock mode.
RUN SARVAM_MOCK=1 npm run build

# Mock mode unless the one running it says otherwise.
ENV NODE_ENV=production
ENV SARVAM_MOCK=1
ENV PORT=3000
EXPOSE 3000

CMD ["npm", "start"]
