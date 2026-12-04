# RaiRoyals Client Management API

**Backend service for POS client licensing, device activation, feedback and software update management.**

RaiRoyals provides the server-side services used by the Gravity POS desktop application to validate client licenses and by the RaiRoyals Management Portal to administer client accounts and software releases.

This repository contains the Express API, MongoDB models, JWT-protected administration routes, license verification logic and file-upload handling.

## System role

The API connects the POS installation lifecycle with the management portal:

- The POS client submits a license key, device identifier, application version and platform during activation.
- The API checks the license record and device binding, then returns the client's access and trial state.
- When requested, the API checks for a matching software release and can return update metadata and a staged replacement license key.
- The management portal uses protected administrative endpoints to maintain clients, review feedback and manage software updates.

## Main capabilities

### License verification and activation
- Validate a supplied license key
- Bind a license to a device identifier
- Reject activation from a different device when a device is already bound
- Return active, trial and blocked client states
- Track the client's current application version and last-seen time
- Support staged license-key rotation during update activation
- Permit a dedicated companion guest identifier in the current implementation

### Client administration
- Create and list client records
- Update client status, remote-block state and trial expiry
- Dashboard statistics for client and trial status

### Feedback
- Accept feedback submitted by a POS client
- Support file attachments
- Associate feedback with a registered client
- List feedback and update its processed state

### Software update management
- Create and list software update records
- Support Windows and Android release targets
- Attach release notes and critical-update metadata
- Target selected clients or make a release generally available
- Delete update records

## Architecture

    Gravity POS desktop client
            |
            | POST /api/verify-license
            v
    RaiRoyals Express API
            |
            +---- JWT admin authentication
            +---- License and device verification
            +---- Trial / blocked status
            +---- Update selection and key rotation
            +---- Feedback and file uploads
            |
            v
    MongoDB (Mongoose models)

    RaiRoyals Management Portal
            |
            +---- /api/admin/login
            +---- /api/admin/stats
            +---- /api/clients
            +---- /api/feedback
            +---- /api/admin/updates
            |
            v
    RaiRoyals Express API

## Technology stack

- Node.js
- Express 5
- MongoDB
- Mongoose 8
- JSON Web Tokens (jsonwebtoken)
- bcryptjs for administrator password hashing
- Multer for feedback and software file uploads
- dotenv for local environment configuration

## Repository structure

    controllers/
      authController.js       Admin login and initial account setup
      clientController.js     Client records, license checks and dashboard stats
      feedbackController.js   Feedback submission and review
      updateController.js     Software release management
    middleware/
      authMiddleware.js       JWT verification for protected admin routes
    models/
      Admin.js                Administrator account model
      Client.js               Client, license and device model
      Feedback.js             Feedback and attachment model
      Update.js               Software update model
    routes/
      index.js                API route definitions
    seed.js                   Initial administrator seed script
    server.js                 Express app and MongoDB connection

## API overview

All application routes are mounted under /api.

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | /verify-license | Verify POS license and device | POS client |
| POST | /submit-feedback | Submit client feedback and attachments | POS client |
| POST | /admin/login | Authenticate management administrator | Public login |
| GET | /admin/setup-first-account | Initial administrator setup | Public in current implementation |
| GET | /admin/stats | Dashboard statistics | JWT |
| GET | /clients | List clients | JWT |
| POST | /clients | Create client | JWT |
| PUT | /clients/:id | Update client status and access controls | JWT |
| GET | /feedback | List submitted feedback | JWT |
| PUT | /feedback/:id | Update feedback processing state | JWT |
| GET | /admin/updates | List software releases | JWT |
| POST | /admin/updates | Publish a software release | JWT |
| DELETE | /admin/updates/:id | Delete a software release | JWT |

The route table reflects the current source code. It is not a promise that every route is production-hardened.

## Local development

### Requirements
- Node.js
- npm
- MongoDB local instance or an accessible MongoDB deployment

### Install dependencies

    npm install

### Configure environment

Create a local .env file:

    PORT=5000
    MONGODB_URI=mongodb://127.0.0.1:27017/rairoyals_management
    JWT_SECRET=replace-with-a-long-random-secret

Use a unique high-entropy secret in every environment. Never commit .env or paste credentials into issue reports.

### Start the API

    npm run dev

The server defaults to port 5000. Useful endpoints:
- Health: GET /health
- Root: GET /

## Related repositories

- [Gravity POS](https://github.com/hussnainmuhammad8012/POS) - Windows desktop POS client that calls the license-verification API.
- [RaiRoyals Management Portal - Frontend](https://github.com/hussnainmuhammad8012/RaiRoyalsCode_frontend) - React administrator interface for client and release management.

## Security and production considerations

This repository documents the current implementation, including areas that require hardening before production deployment:

- The current administrator setup endpoint is publicly reachable and contains a default initial-account flow. It must be disabled or protected after controlled provisioning.
- The JWT implementation includes a fallback signing secret. Production must require an environment-provided secret and fail closed when it is missing.
- CORS currently allows unlisted origins. Production should use an explicit allowlist.
- Upload handling should enforce file type, size and storage policies before accepting untrusted files.
- The public license-verification and feedback endpoints need rate limiting, abuse controls and operational monitoring.
- The package currently has no automated test suite configured; its test script is a placeholder.

Do not use this README as a claim of security certification or production readiness.

## Project

Developed by **Hussnain Muhammad** as the client-management and licensing service for the Gravity POS ecosystem.

**Proprietary project.** Public or private repository visibility does not grant permission to reuse or commercially deploy the software.
