# Use Node.js 18 LTS as base image (MCP SDK requires Node 18+)
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install all dependencies (including dev dependencies for building)
RUN npm ci

# Copy source code
COPY . .

# Build the TypeScript code
RUN npm run build

# Copy data files to build directory (since TypeScript doesn't copy JSON files)
RUN cp -r src/data build/

# Remove dev dependencies after build
RUN npm prune --production

# Create a non-root user for security
RUN addgroup -g 1001 -S nodejs
RUN adduser -S mcp -u 1001

# Change ownership of the app directory
RUN chown -R mcp:nodejs /app
USER mcp

# Expose port (though MCP uses stdio, this is for potential future HTTP interface)
EXPOSE 3000

# Set the entrypoint to run the MCP server
ENTRYPOINT ["node", "build/index.js"]