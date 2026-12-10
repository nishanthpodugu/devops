# CloudTask — AWS DevOps To-Do Application

A React + Express application packaged with Docker and deployed through Jenkins to an AWS EC2 web server. Task data is stored in Amazon RDS for MySQL.

## Architecture

GitHub → Jenkins EC2 → Docker Hub → Web Server EC2 → RDS MySQL

The Jenkins pipeline also uploads a versioned frontend build archive to the private S3 bucket.

## Repository structure

```text
todo-devops-project/
├── backend/
│   ├── config/db.js
│   ├── models/Task.js
│   ├── routes/tasks.js
│   ├── utils/validation.js
│   ├── test/validation.test.js
│   ├── Dockerfile
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/App.jsx
│   ├── src/App.css
│   ├── src/main.jsx
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .env.example
├── .gitignore
├── docker-compose.yml
├── Jenkinsfile
└── README.md
```

## AWS prerequisites

- Jenkins EC2 and Web Server EC2 are in the same VPC.
- Jenkins EC2 has Docker, Node.js 20+, AWS CLI, SSH Agent plugin and Docker Hub access.
- Web Server EC2 has Docker Engine and Docker Compose plugin.
- Web Server security group allows TCP 80 from the internet and SSH 22 from your administration IP and Jenkins security group.
- RDS security group allows TCP 3306 from the Web Server security group.
- Jenkins EC2 IAM role permits upload to `s3://todo-devops-nishanth-2026`.
- Docker Hub repositories exist for `nishanthpodugu/todo-backend` and `nishanthpodugu/todo-frontend`.

## Configure the Web Server EC2 once

Connect to the Web Server EC2:

```bash
mkdir -p ~/todo-app
cd ~/todo-app
nano .env
```

Add your actual RDS values. Do not commit this file:

```dotenv
PORT=5000
DB_HOST=YOUR_RDS_ENDPOINT
DB_PORT=3306
DB_USER=admin
DB_PASSWORD=YOUR_RDS_PASSWORD
DB_NAME=tododb
```

Download the AWS RDS CA bundle into this same directory:

```bash
cd ~/todo-app
wget https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem
chmod 600 .env
```

The Compose file mounts this certificate into the backend container and Node.js verifies the RDS certificate. If you previously downloaded the CA bundle elsewhere, copy it to `~/todo-app/global-bundle.pem`.

## Configure Jenkins

Create these Jenkins credentials:

1. `dockerhub-creds`: Docker Hub username with a Docker Hub access token as the password.
2. `ec2-ssh`: SSH private-key credential for user `ubuntu`, using the key that can connect from Jenkins EC2 to the Web Server EC2.

Attach an IAM role to Jenkins EC2 that permits `s3:PutObject` to:

```text
arn:aws:s3:::todo-devops-nishanth-2026/builds/*
```

Enable the Jenkins GitHub integration that provides `githubPush()`, and configure the GitHub webhook to send push events to Jenkins. You can also run a build manually.

In `Jenkinsfile`, verify `WEB_IP` is the Web Server EC2 **private IPv4 address**. It must be reachable from Jenkins EC2 over SSH. Do not use the public Elastic IP for this pipeline connection.

The pipeline expects `Jenkinsfile` and `docker-compose.yml` in the repository root.

## Push to GitHub

Run these commands from the project root on your local computer:

```bash
git init
git add .
git commit -m "Prepare application for AWS DevOps deployment"
git branch -M main
git remote add origin YOUR_GITHUB_REPOSITORY_URL
git push -u origin main
```

If a remote already exists, use `git remote set-url origin YOUR_GITHUB_REPOSITORY_URL` instead of `git remote add`.

## Pipeline stages

1. Checkout source from GitHub.
2. Install backend dependencies and run automated tests.
3. Build the React frontend.
4. Upload a versioned frontend build archive to S3.
5. Build backend and frontend Docker images.
6. Push versioned and `latest` image tags to Docker Hub.
7. Copy Compose configuration to the Web Server and deploy the pulled images.

## Application endpoints

Open the site at `http://YOUR_WEB_SERVER_ELASTIC_IP/`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | API and database health |
| GET | `/api/tasks` | List tasks |
| POST | `/api/tasks` | Create a task |
| PUT | `/api/tasks/:id` | Update title/completion |
| DELETE | `/api/tasks/:id` | Delete a task |

Example:

```bash
curl http://YOUR_WEB_SERVER_ELASTIC_IP/api/health
curl -X POST http://YOUR_WEB_SERVER_ELASTIC_IP/api/tasks \
  -H 'Content-Type: application/json' \
  -d '{"title":"Learn Docker"}'
```

## Useful Web Server commands

```bash
cd ~/todo-app
docker compose ps
docker compose logs -f backend
docker compose logs -f frontend
docker compose pull
docker compose up -d
```

## Local development

The backend requires a reachable MySQL database and environment variables. Copy `backend/.env.example` to `backend/.env` and fill in your development database settings.

```bash
cd backend
npm install
npm test
npm run dev
```

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite serves the frontend on port 3000 and proxies `/api` requests to `http://localhost:5000`.

## Security notes

- Never commit `.env`, database passwords, SSH private keys, or `global-bundle.pem`.
- Keep RDS private; never open port 3306 to the public internet.
- Allow RDS access from the Web Server security group.
- Use a least-privilege IAM policy for S3.
- The sample Jenkinsfile uses `StrictHostKeyChecking=no` for initial setup convenience. For production, pin the Web Server host key in Jenkins known_hosts and enable strict checking.
- The Jenkins test stage runs automated validation tests; the deployed `/api/health` endpoint checks live database connectivity.
