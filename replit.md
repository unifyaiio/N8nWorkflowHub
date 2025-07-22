# N8N Workflow Gallery

## Overview

This is a full-stack web application that provides a gallery interface for browsing and copying N8N automation workflows. The application features user authentication, fetches workflow data from an external API endpoint, and presents it in an intuitive, responsive interface with search functionality, detailed workflow views, and direct integration with n8n via webhook.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Bundler**: Vite for fast development and optimized builds
- **UI Library**: Shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom N8N-themed color variables
- **State Management**: TanStack Query for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM configured for PostgreSQL
- **Database Provider**: Neon Database (serverless PostgreSQL)
- **Session Management**: Connect-pg-simple for PostgreSQL session storage
- **API Design**: RESTful endpoints with proper error handling

### Build System
- **Development**: tsx for TypeScript execution in development
- **Production**: esbuild for server bundling, Vite for client bundling
- **Type Checking**: Shared TypeScript configuration across client/server/shared modules

## Key Components

### Data Layer
- **Schema Validation**: Zod schemas for runtime type safety
- **Workflow Data Structure**: Handles N8N workflow JSON with metadata parsing
- **Database Schema**: User management with Drizzle ORM (expandable for future features)

### API Layer
- **External Integration**: Fetches workflows from `https://api.yner.io/webhook/create_workflow`
- **Data Validation**: Server-side validation using Zod schemas
- **Error Handling**: Comprehensive error handling with proper HTTP status codes

### UI Components
- **WorkflowCard**: Displays workflow information with N8N-themed styling
- **WorkflowModal**: Detailed workflow view with copy functionality
- **Search Interface**: Real-time filtering of workflows
- **Toast Notifications**: User feedback for actions like copying

### Utility Functions
- **Clipboard Integration**: Cross-browser clipboard API with fallback
- **Workflow Parsing**: JSON parsing and validation for N8N workflow data
- **Query Management**: Optimized data fetching with 5-minute cache

## Data Flow

1. **Initial Load**: Application fetches workflow data from external API
2. **Data Processing**: Server validates and transforms workflow data using Zod schemas
3. **Client Rendering**: React components render workflow cards with search functionality
4. **User Interaction**: Search filters workflows in real-time, modal shows detailed view
5. **Copy Action**: Workflow JSON is copied to clipboard with user feedback via toast

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: Neon database connection
- **drizzle-orm**: Type-safe database ORM
- **@tanstack/react-query**: Server state management
- **@radix-ui/***: Accessible UI primitives
- **zod**: Runtime schema validation
- **tailwindcss**: Utility-first CSS framework

### Development Tools
- **@replit/vite-plugin-runtime-error-modal**: Development error handling
- **@replit/vite-plugin-cartographer**: Replit-specific development features

## Deployment Strategy

### Development Environment
- **Hot Reload**: Vite HMR for client, tsx for server
- **Error Handling**: Runtime error modal for development
- **Replit Integration**: Special handling for Replit environment

### Production Build
- **Client**: Vite builds optimized React bundle to `dist/public`
- **Server**: esbuild bundles Express server to `dist/index.js`
- **Assets**: Static files served from build directory
- **Environment**: Production mode with optimized performance

### Database Management
- **Migrations**: Drizzle Kit for schema migrations
- **Connection**: Environment variable-based database URL
- **Schema**: Shared schema definition in `shared/schema.ts`

## Changelog

- June 27, 2025. Initial setup
- June 27, 2025. Implemented data cleaning functions to remove prefixes (TITLE:, DESCRIPTION:, WORKFLOW CODE:) from workflow data display and copy operations
- June 27, 2025. Added WorkflowViewer component with iframe integration for interactive workflow visualization using n8n preview service
- June 27, 2025. Removed description display from workflow cards as requested by user
- June 27, 2025. Added 3-minute timeout for webhook requests to handle large datasets

## Recent Changes

✓ Clean data display - removed TITLE:, DESCRIPTION:, WORKFLOW CODE: prefixes
✓ Interactive workflow viewer with iframe showing visual workflow representation  
✓ Improved copy functionality - copies clean JSON without prefixes
✓ Enhanced timeout handling for large webhook responses
✓ Updated search to work with cleaned titles
✓ Added "Add to n8n" button that sends both workflow title and JSON data to webhook endpoint
✓ Implemented authentication system with login page and session management
✓ Added logout functionality with button in header
✓ Added "Add API Key" modal for n8n credentials configuration
✓ Integrated API key management with tooltip help and documentation links
✓ Updated all API calls to include JWT Bearer token authentication
✓ Modified both client and server to properly handle authenticated requests
✓ Added API credential verification before workflow creation
✓ Enhanced "Add to n8n" flow with two-step process: verify credentials, then create workflow
✓ Updated workflow retrieval endpoint to use new webhook: get_workflows
✓ Fixed CORS issues by creating server-side proxy endpoints for external API calls
✓ Added /api/verify-n8n, /api/create-workflow, and /api/set-n8n-api endpoints
✓ Fixed verification endpoint to use correct webhook: get_n8n_api (not webhook-test)
✓ Corrected HTTP method from POST to GET for credential verification endpoint
✓ Successfully tested end-to-end workflow creation flow with JWT authentication
✓ Verified both credential verification and workflow creation endpoints work correctly
✓ Implemented performance optimization with server-side caching and pagination
✓ Added 30-minute cache for workflow data to reduce external API calls
✓ Implemented pagination with 20 workflows per page for better performance
✓ Added search functionality integrated with pagination system
✓ Enhanced UI with pagination controls and improved data display
✓ Updated data schema to support new webhook structure with description and link fields
✓ Added description display below workflow iframe in modal view
✓ Improved workflow modal layout with scrollable description section
✓ Updated parsing logic to handle new API response format directly
✓ Implemented registration functionality alongside login with tabbed interface
✓ Added email URL parameter detection to pre-fill login/register forms
✓ Translated all login/register interface text from Portuguese to English
✓ Added form validation and proper error handling for both login and register flows
✓ Implemented comprehensive plan management system with usage tracking for free users
✓ Added workflow viewing restrictions with 10 workflow limit for free plan users
✓ Created usage barrier system that prevents workflow interaction when free limit is reached
✓ Moved usage counter from poor header location to elegant badge in top-right corner
✓ Changed terminology from "views" to "deploys" to match actual functionality
✓ Ensured counter displays exact limit value from API response
✓ Modified deploy counting to only trigger on "Add to n8n" and "Copy Workflow" actions
✓ Added webhook integration to https://api.yner.io/webhook/ipdate_limit for deploy tracking
✓ Implemented button disabling when free users reach 10 deploy limit
✓ Added visual feedback with disabled button states and limit messages
✓ Updated system to support monthly/yearly plans with unlimited access
✓ Removed webhook tracking for paid plans (monthly/yearly) - only free plans trigger webhook
✓ Added green "monthly • unlimited" and "yearly • unlimited" badges for paid users
✓ Ensured all restrictions and limitations only apply to free plan users
✓ Implemented JWT expiration detection and automatic redirect to login page
✓ Added comprehensive 401 error handling across all API calls and contexts
✓ System now removes expired tokens and redirects users seamlessly
✓ Disabled 30-minute cache for fresh API data testing per user request
✓ Updated API data structure to handle new webhook format with id/title/description/tags/link
✓ Implemented workflow ID tracking for copy actions via /api/track-copy endpoint
✓ Added webhook call to https://api.yner.io/webhook/get_workflows_id when copying JSON
✓ Modified parseWorkflowData to handle new simplified data structure without complex JSON parsing
✓ Enhanced copy functionality to use full workflow JSON from webhook response
✓ System now copies complete n8n workflow with all nodes, connections, and metadata
✓ Updated toast messages to indicate "Full Workflow Copied!" when using webhook data
✓ Implemented fallback to original behavior if webhook fails or returns no data
✓ Enhanced login/register page to auto-detect registration flow from URL parameters
✓ Added support for /register?rmail=email@example.com to auto-switch to register tab
✓ System now pre-fills email field when rmail parameter is present in URL
✓ Fixed registration redirect issue by updating response structure handling
✓ Updated both login and registration to properly handle new API response format with success field
✓ Ensured successful registration now properly redirects users to main workflow page
✓ Fixed redirect issue - both login and registration now redirect to https://workflows.quickflow.online/
✓ Updated redirect logic to use window.location.href for external domain navigation
✓ Added 1-second delay before redirect to allow toast message to be seen by users
✓ Fixed API response handling - removed dependency on 'success' field, now only checks for token presence
✓ Updated both login and registration to handle simplified response structure: message + token only
✓ Corrected validation logic to work with current API response format without breaking functionality

## User Preferences

Preferred communication style: Simple, everyday language.
Data display preferences: Remove all prefixes from titles, descriptions, and workflow code when displaying or copying.