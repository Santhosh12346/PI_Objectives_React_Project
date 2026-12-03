# PI Objectives Dashboard (React + GitHub Pages + Google Sheet)

A website anyone can open with a link, no Claude account needed.
- The page is hosted free on **GitHub Pages** (your personal GitHub).
- The shared data is stored in a **Google Sheet** that you own. No database to create. You can open the sheet any time to see, edit or back up the data.
- **Everyone with the link can view.** People who know the **edit password** can add, update and delete.

> Note: GitHub Pages sites are public on free GitHub accounts. Anyone who gets the link can read the objectives. Check with your company before putting confidential information in it.

## Setup (about 20 minutes, three parts)

### Part 1 - The Google Sheet backend
1. Go to https://sheets.google.com and create a **new blank spreadsheet**. Name it "PI Objectives data".
2. Click **Extensions > Apps Script**.
3. Delete the sample code, then open `apps-script/Code.gs` from this project, copy everything and paste it in.
4. On the line `const EDIT_PASSWORD = 'CHANGE-ME-PASSWORD';` type the password you want for editing. Click the save icon.
5. Click **Deploy > New deployment**. Click the gear icon next to "Select type" and choose **Web app**.
   - Description: anything
   - **Execute as: Me**
   - **Who has access: Anyone**
6. Click **Deploy**, then **Authorize access**, choose your Google account, and when Google shows "This app isn't verified" click **Advanced > Go to ... (unsafe) > Allow**. (It is your own script.)
7. Copy the **Web app URL** (it ends with `/exec`). You need it in Part 3.
8. Test it: paste that URL in a new browser tab. You should see text starting with `{"objectives":[]`.

### Part 2 - Put the code on GitHub
1. On https://github.com click **New repository**, name it for example `pi-objectives`, keep it **Public**, and create it.
2. Upload this project's files (**Add file > Upload files**, drag in everything in this folder, including the hidden `.github` folder), or use git:
       git init
       git add .
       git commit -m "PI objectives dashboard"
       git branch -M main
       git remote add origin https://github.com/YOUR-NAME/pi-objectives.git
       git push -u origin main

### Part 3 - Connect and publish
1. In the repository: **Settings > Secrets and variables > Actions > Variables tab > New repository variable**
   - Name: `VITE_SCRIPT_URL`
   - Value: the Web app URL from Part 1 step 7
2. **Settings > Pages > Build and deployment > Source = GitHub Actions.**
3. Open the **Actions** tab. If "Deploy to GitHub Pages" has not run, open it and click **Run workflow**. Wait for the green tick.
4. Your link: `https://YOUR-NAME.github.io/pi-objectives/` - share it with your team.

## Using it
- Everyone opens the link and sees the dashboard.
- To edit: click **Unlock editing**, enter the password, then use **+ Add Objective**, **Update** and **Delete**. Share the password only with people who should edit.
- Changes show for everyone; open pages refresh about once a minute.
- The data is in the "Objectives" tab of your Google Sheet. You can fix or bulk-add rows there too (keep the column headers and give each row a unique value in the `key` column, for example 1, 2, 3).

## Update history
Every time someone saves an update, a snapshot (date, status, progress, accomplishments, risks, next steps) is added to the **History** tab of your Google Sheet. Click an Objective ID to see its history: the change since the previous update, a progress trend line, and a timeline, newest first.
- When editing, untick "Record this update in the history" to fix a typo without adding an entry.
- Objectives created before history existed get a starting entry the first time they are updated.
- Deleting an objective also deletes its history.

## Changing the password or the backend code later
Edit `Code.gs` in the Apps Script editor, save, then **Deploy > Manage deployments > pencil icon > Version: New version > Deploy**. The URL stays the same. (Saving alone does not update the live web app.)

## Changing the dashboard later
Edit the files (or ask Claude for new ones), commit to the `main` branch, and GitHub rebuilds and republishes in about a minute. The data in the Google Sheet is untouched.

## Running on your own computer
    npm install
    copy .env.example to .env.local and put in your Web app URL
    npm run dev
Without the URL the app runs in demo mode and saves only in your browser.

## If your company does not allow Google
Tell Claude. The same website can be pointed at a SharePoint list or Excel file through Microsoft instead.

## Project layout
- `src/App.jsx` - the page and its logic
- `src/api.js` - reads and writes the data (Google Sheet, or browser demo mode)
- `src/components/` - table, summary cards, dialogs
- `apps-script/Code.gs` - the backend, pasted into Google Apps Script
- `.github/workflows/deploy.yml` - builds and publishes to GitHub Pages
