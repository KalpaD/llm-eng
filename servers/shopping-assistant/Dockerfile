# Use Node.js 18 as the base image
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package.json and package-lock.json
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Expose port if needed (for HTTP server in the future)
# EXPOSE 3000

# Set executable permissions for the entry point
RUN chmod +x build/index.js

# Command to run the application
CMD ["node", "build/index.js"]