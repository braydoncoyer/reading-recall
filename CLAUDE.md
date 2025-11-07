# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ReadingRecall (also known as ResumeReads) is a web application that helps readers track their progress in books and get AI-generated summaries up to their current chapter when they want to resume reading after a break.

### Core Features
- Search for books using the Google Books API
- Add books to personal library with progress tracking
- Update reading progress (current chapter)
- Request AI-generated summaries up to current reading point
- Mark books as completed
- Tiered subscription system for premium features

### Tech Stack
- **Frontend/Backend**: Next.js 16 with App Router
- **Authentication/Payments**: Clerk with Clerk Billing
- **Database**: Supabase (PostgreSQL)
- **AI Summaries**: OpenAI API (GPT-4o)
- **Book Data**: Google Books API
- **Styling**: Tailwind CSS v4
- **Deployment**: Vercel

### Subscription Tiers

**Free Tier**
- Add up to 3 books
- 3 free summaries per month
- Basic progress tracking

**Basic Tier ($4.99/month)**
- Unlimited books
- 15 summaries per month
- Progress tracking
- Save past summaries

**Premium Tier ($9.99/month)**
- Everything in Basic
- Unlimited summaries
- Detailed character and theme analysis
- Export summaries to PDF

## User Flow & Pages

### Home/Dashboard Page (After Login)
- Centered search bar for discovering new books
- Grid layout of popular books below search bar
- Each popular book displays cover image and book name
- Users can quickly add popular books to their library

### Book Search Page
- Triggered when user searches from home page
- Lists search results from Google Books API
- Each result displays:
  - Book cover image
  - Book name
  - "Mark as Read" button
  - "Add to Library" button

### Bookshelf Page
- Displays all books in user's library
- Grid/list view of book covers
- Clicking a book navigates to Book Detail page

### Book Detail Page (Core Feature)
- Shows book information and cover
- Progress tracker: user can view/update current chapter number
- **AI Summary Feature** (main functionality):
  - Generates summary of chapters 1 through current chapter (e.g., chapters 1-5 if user is starting chapter 6)
  - Includes key plot points, characters, and important details
  - Three summary length options: **Short**, **Medium**, **Long**
  - Powered by OpenAI GPT API
  - Respects subscription tier limits on summary generation

## Development Commands

```bash
# Start development server (http://localhost:3000)
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linter
npm run lint
```

## Architecture

### Framework & Routing
- **Next.js 16** with App Router (not Pages Router)
- All routes are defined in `src/app/` directory using the file-system based routing
- Server Components are used by default; Client Components require `"use client"` directive
- Layouts cascade through the directory structure (root layout at `src/app/layout.tsx`)

### Styling
- **Tailwind CSS v4** (newer inline theme syntax)
- CSS variables are defined in `src/app/globals.css` using `@theme inline` directive
- Geist fonts (Geist Sans and Geist Mono) are loaded via `next/font/google`
- Dark mode using `prefers-color-scheme` media query
- Custom CSS variables: `--background`, `--foreground`, `--font-geist-sans`, `--font-geist-mono`

### TypeScript Configuration
- Path alias: `@/*` maps to `./src/*`
- Strict mode enabled
- React 19 JSX transform (`jsx: "react-jsx"`)
- Target: ES2017

### ESLint Configuration
- Uses ESLint v9 with flat config format (`eslint.config.mjs`)
- Next.js recommended rules enabled (`eslint-config-next`)
- TypeScript rules included
- Ignores: `.next/`, `out/`, `build/`, `next-env.d.ts`

### External Services & APIs
- **Clerk**: Handles authentication, user management, and billing/subscriptions
- **Supabase**: PostgreSQL database for storing user libraries, book progress, and summary history
- **OpenAI API**: Generates AI summaries using GPT-4o model
- **Google Books API**: Fetches book metadata, covers, and chapter information

### MCP Integration (Model Context Protocol)
This project uses MCP servers to enable Claude Code to directly interact with external services:

**Supabase MCP**
- Allows Claude Code to directly query and modify Supabase database tables
- Enables running SQL migrations without manual intervention
- Provides read/write access to all tables for development
- Usage: Claude can execute queries, create tables, insert data, and manage schema

**Vercel MCP**
- Enables Claude Code to interact with Vercel deployment and project settings
- Can manage environment variables directly in Vercel
- Provides access to deployment logs and build information
- Usage: Claude can deploy, configure env vars, and monitor deployments

**Benefits**:
- Faster iteration: Claude can make database changes directly
- Seamless deployments: Push code and deploy in one workflow
- Environment management: Update env variables without leaving the conversation
- Debugging: Access logs and database state directly

**When to Use MCPs**:
- **Database Schema Changes**: Use Supabase MCP to create/modify tables, indexes, and RLS policies
- **Data Verification**: Query tables to verify migrations or debug data issues
- **Deployment**: Use Vercel MCP to deploy after code changes are committed
- **Environment Variables**: Add or update env vars in Vercel without manual dashboard access
- **Debugging Production**: Check deployment logs and database state for production issues

**MCP Usage Guidelines**:
- Always verify MCP access at the start of a development session
- Use Supabase MCP for SQL operations instead of manual migrations
- Coordinate deployments: write code → commit → deploy via Vercel MCP
- Query database after migrations to confirm schema changes
- Use Vercel MCP to monitor build status after deployments

## Project Structure

```
src/
  app/
    layout.tsx              # Root layout with font configuration
    page.tsx                # Home/Dashboard page with search and popular books
    globals.css             # Global styles with Tailwind v4 theme
    favicon.ico
    search/
      page.tsx              # Book search results page
    bookshelf/
      page.tsx              # User's library/bookshelf page
    book/
      [id]/
        page.tsx            # Book detail page with progress and AI summary
```

**Note**: The above structure represents the expected pages based on application requirements. Actual implementation may vary.

## Key Implementation Details

### Tailwind CSS v4 Changes
- Uses `@import "tailwindcss"` instead of `@tailwind` directives
- Theme customization via `@theme inline` in CSS
- PostCSS plugin: `@tailwindcss/postcss`

### Font Configuration
- Fonts are configured in root layout, not in individual pages
- Font variables are applied to `<body>` element and available globally via CSS variables

### Image Optimization
- Use `next/image` component for all images
- Static assets in `/public` directory (e.g., `/next.svg`, `/vercel.svg`)
