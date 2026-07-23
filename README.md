\
# CloudInsight AI - Sprint 1 Complete

This is a complete replacement project containing the Sprint 0 foundation plus Azure multi-subscription inventory.

## Included

- React + TypeScript frontend
- FastAPI backend
- PostgreSQL database
- Redis
- Worker
- Scheduler
- pgAdmin
- Azure CLI authentication
- Multi-subscription discovery
- Resource Group discovery
- Azure Resource Graph inventory
- Inventory APIs
- Searchable inventory web page
- Scan history
- PowerShell setup and scan scripts

## Installation on Windows

1. Stop the old project:

```powershell
cd C:\Projects\CloudInsight-AI
docker compose down -v
```

2. Rename or delete the existing folder.

3. Extract this ZIP so the final path is:

```text
C:\Projects\CloudInsight-AI
```

4. Open PowerShell in the project folder.

5. Run:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
Copy-Item .env.example .env
.\scripts\start.ps1
```

6. Verify:

```powershell
docker compose ps
```

## Azure Inventory Scan

Login first:

```powershell
az login
```

Then run either command:

```powershell
.\scan-azure.ps1
```

or:

```powershell
.\scripts\scan-azure.ps1
```

## URLs

- Web UI: http://localhost:3000
- API: http://localhost:8000
- Swagger: http://localhost:8000/docs
- Health: http://localhost:8000/health
- pgAdmin: http://localhost:5050

## pgAdmin

- Email: admin@example.com
- Password: admin123

Use the following PostgreSQL connection inside pgAdmin:

- Host: postgres
- Port: 5432
- Database: cloudinsight
- Username: cloudinsight
- Password: cloudinsight_dev

## Reset

```powershell
.\scripts\reset.ps1
```

## Stop

```powershell
.\scripts\stop.ps1
```
