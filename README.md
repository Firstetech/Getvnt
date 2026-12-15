# GETVNT - AI-Powered CRM SaaS MVP

A complete multi-tenant CRM solution built with Next.js 15, TypeScript, Prisma, and Docker.

## 🚀 Features

- **Multi-tenant Architecture**: Each tenant has complete data isolation
- **AI Lead Qualification**: Smart lead scoring and categorization
- **CRM Dashboard**: Contacts, Leads, Deals, Activities management
- **Pipeline Management**: Visual Kanban board for deal tracking
- **Team Collaboration**: Role-based access and task assignment
- **Automation Engine**: Workflow automations based on triggers
- **Analytics Dashboard**: Real-time sales metrics and insights
- **SaaS Owner Control Centre**: Tenant and subscription management

## 🏗️ Project Structure

```
getvnt-project/
├── apps/
│   └── web/                 # Next.js frontend application
│       ├── src/
│       │   ├── app/         # App Router pages
│       │   │   ├── landing/          # Marketing landing page
│       │   │   ├── auth/             # Authentication pages
│       │   │   ├── dashboard/        # CRM dashboard pages
│       │   │   ├── api/              # API routes
│       │   │   └── saas-owner/       # Owner control centre
│       │   ├── components/           # UI components
│       │   └── styles/               # Global styles
│       ├── prisma/              # Prisma schema and migrations
│       └── public/                  # Static assets
├── packages/
│   └── database/            # Shared database package with Prisma types
├── docker-compose.yml       # Docker Compose configuration
├──Dockerfile              # Production Docker image
└── README.md
```

## 🛠️ Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript
- **Styling**: Tailwind CSS 4, shadcn/ui components
- **Database**: PostgreSQL 16, Prisma ORM
- **State Management**: React Hooks, Context API
- **Deployment**: Docker, Vercel-ready

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ or pnpm
- Docker and Docker Compose
- PostgreSQL (or use Docker)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/your-org/getvnt.git
cd getvnt-project
```

2. Install dependencies:
```bash
pnpm install
```

3. Set up environment variables:
```bash
cp apps/web/.env.example apps/web/.env
# Edit .env with your configuration
```

4. Set up the database:
```bash
# Start PostgreSQL
docker-compose up -d postgres

# Run migrations
cd apps/web
npx prisma migrate dev --name init

# Seed the database
npx prisma db seed
```

5. Start the development server:
```bash
pnpm dev
```

The app will be available at http://localhost:3000

## 📦 Available Scripts

```bash
pnpm dev              # Start development server
pnpm build            # Build production app
pnpm start            # Start production server
pnpm lint             # Run ESLint
pnpm prisma           # Run Prisma commands
```

## 🐳 Docker Deployment

### Build and run locally:
```bash
docker-compose up --build
```

### Production build:
```bash
docker build -t getvnt .
docker run -p 3000:3000 -d getvnt
```

## 🌐 URLs

After starting the application:

- **Frontend**: http://localhost:3000
- **Landing Page**: http://localhost:3000/landing
- **Dashboard**: http://localhost:3000/dashboard/overview
- **Login**: http://localhost:3000/auth/login
- **Register**: http://localhost:3000/auth/register
- **SaaS Control Centre**: http://localhost:3000/saas-owner/control-centre

## 🔐 Authentication

The app uses email-based authentication for MVP purposes. The demo users are stored in localStorage for testing.

To implement proper authentication:
1. Set up NextAuth.js or similar
2. Configure providers (Google, GitHub, Email)
3. Implement session management

## 📊 Database Schema

Run the following commands to set up the database:

```bash
# Generate Prisma Client
npx prisma generate

# Create migrations
npx prisma migrate dev --name init

# Open Prisma Studio (GUI for database)
npx prisma studio
```

## 🎨 Customization

### Adding New Pages

1. Create a new folder in `apps/web/src/app/dashboard/`
2. Add a `page.tsx` file
3. Add the route to the navigation in `apps/web/src/components/layout.tsx`

### Adding New API Routes

1. Create a new folder in `apps/web/src/app/api/`
2. Add a `route.tsx` file with GET/POST/PUT/DELETE handlers

### Extending the Database

1. Modify `apps/web/prisma/schema.prisma`
2. Run `npx prisma migrate dev --name <migration-name>`
3. Run `npx prisma generate`

## 📱 Dashboard Pages

- **Overview**: Stats cards and quick actions
- **Contacts**: Customer and lead management
- **Companies**: Company profiles and associations
- **Leads**: Lead list with scoring and status
- **Deals**: Pipeline Kanban view
- **Pipeline**: Deals by stage with values
- **Activities**: Call, email, meeting tracking
- **Analytics**: Sales performance metrics
- **AI Qualification**: Lead scoring insights
- **Automations**: Workflow configurations
- **Team**: User management
- **Settings**: Account and billing settings

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🚀 Vercel Deployment

1. Push to GitHub
2. Connect your Vercel account
3. Set environment variables in Vercel dashboard:
   - `DATABASE_URL`
   - `NEXTAUTH_SECRET`
   - `NEXTAUTH_URL`
   - `STRIPE_SECRET_KEY`
   - `OPENAI_API_KEY`

4. Configure build settings:
   - Build Command: `pnpm build`
   - Output Directory: `.next`