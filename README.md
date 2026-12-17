# QuickNotes – Simple Notes Management System

Add, view and delete notes. HTML/CSS/JS + Nginx frontend, Flask backend, Docker, GitHub Actions, GHCR, AWS EC2.

> Notes are stored in memory. **They are erased on every restart or redeploy.** There is no login, so don't store anything private.

## Folder structure

```
quicknotes/
├── frontend/
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   ├── nginx.conf
│   └── Dockerfile
├── backend/
│   ├── app.py
│   ├── requirements.txt
│   └── Dockerfile
├── docker-compose.yml
├── .github/
│   └── workflows/
│       └── ci-cd.yml
├── .gitignore
└── README.md
```

## Part 1: Run locally

Install and open [Docker Desktop](https://www.docker.com/products/docker-desktop/). Then, inside the `quicknotes` folder:

```bash
docker compose up --build -d
```

Open http://localhost:8080. To stop it: `docker compose down`

## Part 2: Deploy to AWS

### 1. Create the EC2 instance
AWS Console → EC2 → **Launch instance**
- Name: `quicknotes`
- Image: **Ubuntu Server 24.04 LTS**
- Type: a Free Tier eligible type (e.g. `t3.micro`)
- Key pair: create `quicknotes-key` (.pem) and save the download
- Security group inbound rules:

| Type | Port | Source    | Why |
|------|------|-----------|-----|
| SSH  | 22   | 0.0.0.0/0 | You and GitHub Actions (its IPs change) |
| HTTP | 80   | 0.0.0.0/0 | Visitors |

Do **not** open 5000. Port 22 open to everyone is OK for a short-lived learning server with key-only login (the Ubuntu default); terminate the instance when you're done.

Copy the instance's **Public IPv4 address**. It changes if you stop/start the instance (use an Elastic IP to keep it fixed).

### 2. Install Docker and Docker Compose
On your computer, in the folder with the key (replace `EC2_IP`):

```bash
chmod 400 quicknotes-key.pem          # Mac/Linux only
ssh -i quicknotes-key.pem ubuntu@EC2_IP
```

Now, on the server:

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker ubuntu
exit
```

Connect again and check that both work without `sudo`:

```bash
ssh -i quicknotes-key.pem ubuntu@EC2_IP
docker ps
docker compose version
exit
```

### 3. Create the GitHub repo and add secrets
Create a new **empty** repo on github.com named `quicknotes`.
Go to the repo → **Settings → Secrets and variables → Actions → New repository secret** and add these four:

| Secret         | Value |
|----------------|-------|
| `EC2_HOST`     | The public IP, e.g. `13.233.10.20` (no `http://`) |
| `EC2_USER`     | `ubuntu` |
| `EC2_SSH_KEY`  | Entire contents of `quicknotes-key.pem`, including the BEGIN and END lines |
| `EC2_HOST_KEY` | Output of `ssh-keyscan -t ed25519 EC2_IP` run on your computer (the line starting with your IP) |

You don't need a token for GHCR. The workflow uses GitHub's built-in `GITHUB_TOKEN`.

### 4. Push the code (this deploys it)
Inside the `quicknotes` folder (replace `YOUR_USERNAME`):

```bash
git init -b main
git add .
git commit -m "QuickNotes"
git remote add origin https://github.com/YOUR_USERNAME/quicknotes.git
git push -u origin main
```

Keep `quicknotes-key.pem` **outside** this folder.

### 5. Open the app
Watch the **Actions** tab. When both jobs are green, open `http://EC2_IP` (http, not https).

Every later `git push` to `main` redeploys automatically.

## API

| Method | Endpoint          | Description    |
|--------|-------------------|----------------|
| GET    | `/api/health`     | Backend health |
| GET    | `/health`         | Frontend health|
| GET    | `/api/notes`      | List notes     |
| POST   | `/api/notes`      | Add `{"text": "..."}` |
| DELETE | `/api/notes/<id>` | Delete a note  |

## If something breaks

| Problem | Fix |
|---------|-----|
| Port 8080 busy locally | Create a file `.env` containing `APP_PORT=8081`, run again, open port 8081 |
| `Host key verification failed` | Re-run `ssh-keyscan` and update `EC2_HOST_KEY` |
| SSH timeout in Actions | Check port 22 rule and that `EC2_HOST` is the current IP |
| `Permission denied (publickey)` | Re-paste the whole .pem into `EC2_SSH_KEY`; check `EC2_USER` is `ubuntu` |
| `permission denied ... docker.sock` | Run the `usermod` command from step 2 again |
| `denied` when pushing to GHCR | If a package with this name already existed, open it → Package settings → Manage Actions access → add this repo with Write |
| `git push` rejects the workflow file | Your token needs the `workflow` scope (or run `gh auth login`) |

## Verification checklist

- [ ] `http://localhost:8080` shows the dashboard
- [ ] I can add a note and see a green message
- [ ] I can delete a note
- [ ] An empty note shows a red message
- [ ] All 4 GitHub Secrets are added
- [ ] Both jobs in the Actions tab are green
- [ ] GHCR shows `frontend` and `backend` packages
- [ ] `http://EC2_IP/api/health` returns `{"status":"ok"}`
- [ ] `http://EC2_IP` shows the app
- [ ] No `.pem` file or password is in the repo
