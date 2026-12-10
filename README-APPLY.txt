Swasthgram - ALL updates in ONE zip (security fixes + admin script + 3D hero + Hindi/English + UI polish + contact/hero fixes)

HOW TO APPLY (PowerShell, from the Swasthgram project folder):
1. Extract this zip INTO the Swasthgram folder (Replace = Yes).
2. Delete these 3 old files (they were renamed/deleted in the updates):
   Remove-Item "server\testConnection.js" -Force -ErrorAction SilentlyContinue
   Remove-Item "client\client\src\components\Howitworks.jsx" -Force -ErrorAction SilentlyContinue
   Remove-Item "client\client\src\components\contact.jsx" -Force -ErrorAction SilentlyContinue
   (App.css is already gone from this zip - do NOT restore it.)
3. cd client\client ; npm install ; npm run dev
