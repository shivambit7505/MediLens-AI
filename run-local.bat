@echo off 
start "Backend" cmd /k "cd /d e:\MediLens AI\backend && mvnw.cmd spring-boot:run" 
start "Frontend" cmd /k "cd /d e:\MediLens AI\frontend && npm run dev"
