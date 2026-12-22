// What the setup video says and shows. One scene a step; one line a sentence
// or two. `L(caption, spoken)`: the second only when a voice needs it spelled
// another way ("S Q L", "Supa base").
//
// WRITTEN FOR SOMEBODY WHO HAS NEVER OPENED A TERMINAL. Every new word is
// explained the first time, and a step that can go wrong says what you should
// see. The steps are docs/START-HERE.md: when that changes, change this and run
// docs/video/make.mjs (docs/video/README.md).

const L = (cap, say = cap) => ({ cap, say });

export const scenes = [
  {
    kind: 'title',
    title: 'Build your own church app',
    sub: 'Open Sentry Beacon, one step at a time',
    lines: [
      L('Welcome. This video shows you how to build your own church app, one step at a time.', 'Welcome. This video shows you how to build your own church application, one step at a time.'),
      L('It is free. You do not need to write any code. It takes about an hour, and most of that is waiting.'),
      L('You can pause at any time. Every step is also written down in the guide.'),
    ],
  },
  {
    kind: 'list', after: 0, title: 'The four free services you will use',
    items: [
      { on: 0, head: 'GitHub', text: 'keeps the app’s code, like a library' },
      { on: 1, head: 'Supabase', text: 'keeps your church’s information, like a locked filing cabinet' },
      { on: 2, head: 'Vercel', text: 'puts the app on the internet, so phones can open it' },
      { on: 3, head: 'Brevo', text: 'sends the invitation e-mails, like a post office' },
    ],
    lines: [
      L('You will use four services. Each one has a free plan. GitHub keeps the code of the app, like a library.', 'You will use four services. Each one has a free plan. Git Hub keeps the code of the application, like a library.'),
      L('Supabase keeps your church’s information, like a locked filing cabinet.', 'Supa base keeps the information of your church, like a locked filing cabinet.'),
      L('Vercel puts the app on the internet, so people can open it on their phones.', 'Ver sell puts it on the internet, so people can open it on their phones.'),
      L('And Brevo sends the invitation e-mails, like a post office.', 'And Brevo sends the invitation emails, like a post office.'),
    ],
  },
  {
    step: 1, title: 'Get your computer ready', kind: 'list',
    items: [
      { on: 0, head: 'Install Node.js  (nodejs.org)', text: 'version 22 or 24. It runs the app on your computer' },
      { on: 1, head: 'Install Git  (git-scm.com)', text: 'it downloads the code' },
      { on: 2, head: 'Make a free account  (github.com)', text: 'you will also use it to sign in to Vercel' },
    ],
    note: { on: 3, tone: 'warn', text: 'Practise first. No real people’s details yet.' },
    lines: [
      L('Step 1. Install Node.js, version 22 or 24. This is what runs the app on your computer.', 'Step one. Install Node J S, version 22 or 24. This is what runs the app on your computer.'),
      L('Then install Git, which downloads the code. For both, open the installer and keep pressing Next.'),
      L('Now make a free account on GitHub.', 'Now make a free account on Git Hub.'),
      L('Your first copy is for practice. Please do not use real people’s details in it yet.'),
    ],
  },
  {
    step: 2, title: 'Make your own copy', kind: 'list',
    items: [
      { on: 0, head: 'On github.com, search for  Open-Sentry-Beacon', text: 'open the project, and press the Fork button near the top right' },
      { on: 1, head: 'Open a terminal', text: 'Windows: Start menu, type powershell       Mac: Cmd + Space, type terminal' },
    ],
    note: { on: 2, tone: 'info', text: 'Type a line, press Enter, and wait for it to finish.' },
    lines: [
      L('Step 2. On GitHub, open the project page, and press the button called Fork. A fork is simply your own copy.', 'Step two. On Git Hub, open the project page, and press the button called fork. A fork is simply your own copy.'),
      L('Next, open a terminal. A terminal is a window where you type instructions for your computer.'),
      L('You type one line, press Enter, and wait for it to finish before you type the next one.'),
    ],
  },
  {
    step: 3, title: 'Download it and start it', kind: 'terminal',
    term: [
      { on: 0, dim: '# 1. Download your copy' },
      { on: 0, cmd: 'git clone https://github.com/<your-account>/Open-Sentry-Beacon.git' },
      { on: 1, dim: '# 2. Go into its folder' },
      { on: 1, cmd: 'cd Open-Sentry-Beacon' },
      { on: 2, dim: '# 3. Install what it needs' },
      { on: 2, cmd: 'npm install' },
      { on: 3, dim: '# 4. Start it' },
      { on: 3, cmd: 'npm run dev' },
    ],
    lines: [
      L('Step 3. This line downloads your copy. Where it says your account, type your own GitHub name.', 'Step three. This line downloads your copy. Where it says your account, type your own Git Hub name.'),
      L('This line goes into the folder that you just downloaded.'),
      L('This one installs what the app needs. It takes a minute or two. Warnings here are normal.'),
      L('And this one starts the app. Leave this window open while you work.'),
    ],
  },
  {
    step: 4, title: 'Look around', kind: 'shots', url: 'localhost:3000',
    shots: [{ on: 0, file: 'door' }, { on: 1, file: 'pick' }, { on: 2, file: 'desk' }, { on: 3, file: 'talk' }],
    lines: [
      L('Step 4. Open your web browser, and go to localhost:3000. That address means: this computer.', 'Step four. Open your web browser, and go to local host, three thousand. That address means, this computer.'),
      L('You should see the app, with sample people in it. Choose who you want to be.'),
      L('This is what a Guide sees: the people they walk with, and what needs them today.'),
      L('And this is a private conversation. Look around as much as you like. You cannot break anything here.'),
    ],
  },
  {
    step: 5, title: 'Make a place for your information', kind: 'list',
    intro: ['A database', 'the safe home for your church’s information'],
    items: [
      { on: 1, head: 'supabase.com  →  New project', text: 'give it a name, and choose a region near you' },
      { on: 2, head: 'Choose a database password', text: 'letters and numbers. Save it in a password manager' },
      { on: 3, head: 'Wait two minutes, then open Settings  →  API', text: 'leave that page open for the next step' },
    ],
    lines: [
      L('Step 5. So far, everything is only in your browser. For a real church, the information needs a safe home. That is called a database.', 'Step five. So far, everything is only in your browser. For a real church, the information needs a safe home. That is called a database.'),
      L('Sign up at Supabase, and create a new project.', 'Sign up at Supa base, and create a new project.'),
      L('Choose a strong database password, and keep it somewhere safe. You will need it in step 7.', 'Choose a strong database password, and keep it somewhere safe. You will need it in step seven.'),
      L('Wait about two minutes. Then open Settings, and the page called API. Leave that page open.', 'Wait about two minutes. Then open Settings, and the page called A P I. Leave that page open.'),
    ],
  },
  {
    step: 6, title: 'Connect the app to it', kind: 'terminal',
    term: [
      { on: 0, cmd: 'cd Open-Sentry-Beacon' },
      { on: 0, cmd: 'npm run setup' },
      { on: 1, out: '1 of 2 — Project URL', tone: 'bold' },
      { on: 1, type: 'https://your-project.supabase.co' },
      { on: 1, out: '2 of 2 — Public key', tone: 'bold' },
      { on: 1, type: 'sb_publishable_…' },
      { on: 3, out: 'Saved to .env.local', tone: 'good' },
    ],
    note: { on: 2, tone: 'stop', text: 'Publishable key: yes.     Secret key: never.' },
    lines: [
      L('Step 6. Open a second terminal window, go into the folder again, and type: npm run setup.', 'Step six. Open a second terminal window, go into the folder again, and type, N P M, run, setup.'),
      L('It asks two questions. Copy both answers from the page you left open: the project address, and the publishable key.'),
      L('Be careful. There is also a secret key on that page. Never use that one here. It opens everything.'),
      L('When it says saved, the app knows where your database is.'),
    ],
  },
  {
    step: 7, title: 'Build the tables', kind: 'terminal',
    intro: ['Shelves, and rules', 'where each thing is kept, and who may see it'],
    term: [
      { on: 1, dim: '# In Supabase:  Connect  →  Session pooler  →  copy the address' },
      { on: 2, dim: '# In that address, change [YOUR-PASSWORD] to your password' },
      { on: 2, cmd: 'npx supabase db push --db-url "<that address>"' },
      { on: 3, dim: '# It lists the files. Type Y, and press Enter.' },
    ],
    note: { on: 4, tone: 'info', text: 'After every update, run this same line again.' },
    lines: [
      L('Step 7. Your database is still empty. This step builds the shelves, and the rules about who may see what.', 'Step seven. Your database is still empty. This step builds the shelves, and the rules about who may see what.'),
      L('In Supabase, press Connect, choose Session pooler, and copy the address it shows.', 'In Supa base, press Connect, choose Session pooler, and copy the address it shows.'),
      L('Add your database password to that address, where it says your password. Then run this line.'),
      L('It lists the files it will use. Type the letter Y, and press Enter.', 'It lists the files it will use. Type the letter, Y, and press Enter.'),
      L('When you update the app later, run this same line again. It only adds what is new.'),
    ],
  },
  {
    step: 8, title: 'Make yourself the first Director', kind: 'list',
    intro: ['The first person is you', 'you add yourself once. Everybody after you is invited'], url: 'localhost:3000/setup',
    items: [
      { on: 1, head: 'Supabase  →  Authentication  →  Users  →  Add user', text: 'your e-mail, a strong password, and tick Auto Confirm User' },
      { on: 2, head: 'Open the file  01_make_me_the_first_director.sql', text: 'it is in your folder, under supabase, then seed. Change its two lines' },
      { on: 3, head: 'Supabase  →  SQL Editor', text: 'paste the whole file, and press Run' },
      { on: 4, head: 'Start the app again, and sign in', text: 'in the first terminal:  Ctrl + C,  then  npm run dev' },
    ],
    shots: [{ on: 5, file: 'setup' }],
    lines: [
      L('Step 8. People join this app by invitation, so there is no sign-up page. The first person is you, and you add yourself by hand.', 'Step eight. People join this app by invitation, so there is no sign up page. The first person is you, and you add yourself by hand.'),
      L('In Supabase, open Authentication, then Users, and add a user with your own e-mail and a strong password.', 'In Supa base, open Authentication, then Users, and add a user with your own email and a strong password.'),
      L('Now find this file in the folder you downloaded. Change two lines: your e-mail, and the name of your church.', 'Now find this file in the folder you downloaded. Change two lines. Your email, and the name of your church.'),
      L('Copy the whole file into the SQL Editor in Supabase, and press Run.', 'Copy the whole file into the S Q L editor in Supa base, and press Run.'),
      L('Start the app again, and sign in. You should see the Director’s screen.', 'Start the app again, and sign in. You should see the screen for Directors.'),
      L('If something does not work, open the setup page. It checks your work, and tells you which step you are on.'),
    ],
  },
  {
    step: 9, title: 'Put it on the internet', kind: 'list',
    items: [
      { on: 0, head: 'vercel.com  →  Add New  →  Project', text: 'sign in with GitHub, and import your copy' },
      { on: 1, head: 'Environment Variables', text: 'copy the two NEXT_PUBLIC_ lines from the file .env.local' },
      { on: 2, head: 'Press Deploy', text: 'after about a minute you have your own web address' },
      { on: 3, head: 'Supabase  →  Authentication  →  URL Configuration', text: 'Site URL: https://your-address      Redirect URLs: https://your-address/**' },
    ],
    lines: [
      L('Step 9. Sign in to Vercel with your GitHub account, and import your copy of the app.', 'Step nine. Sign in to Ver sell with your Git Hub account, and import your copy of the app.'),
      L('Before you continue, add two settings. They are in your folder, in a file called .env.local. Copy both lines.', 'Before you continue, add two settings. They are in your folder, in a file called, dot E N V, dot local. Copy both lines.'),
      L('Then press Deploy. After about a minute, your app has its own web address.', 'Then press Deploy. After about a minute, your application has its own web address.'),
      L('Give that address to Supabase too. If you forget this, the links in your e-mails will not work.', 'Give that address to Supa base too. If you forget this, the links in your emails will not work.'),
    ],
  },
  {
    step: 10, title: 'Turn on invitations', kind: 'mixed',
    items: [
      { on: 0, head: 'brevo.com', text: 'confirm your sender address, then make an API key. IP restriction: off' },
      { on: 1, head: 'Supabase  →  Edge Functions  →  Secrets', text: 'BREVO_API_KEY      BREVO_SENDER      SITE_URL' },
    ],
    term: [
      { on: 2, cmd: 'npx supabase login' },
      { on: 2, cmd: 'npx supabase functions deploy invite --project-ref <ref>' },
      { on: 3, dim: '# <ref> is the first part of https://<ref>.supabase.co' },
    ],
    lines: [
      L('Step 10. Make a free Brevo account. Confirm the address you will send from, and create a key. Leave the IP restriction off.', 'Step ten. Make a free Brevo account. Confirm the address you will send from, and create a key. Leave the I P restriction off.'),
      L('In Supabase, save three things: that key, your sender address, and the web address of your app.', 'In Supa base, save three things. That key, your sender address, and the web address of your app.'),
      L('Then type these two lines. They switch on the part that sends the invitations.'),
      L('The last word is your project’s short name. It is the first part of your Supabase address.', 'The last word is the short name of your project. It is the first part of your Supa base address.'),
      L('Now test it. Invite a second e-mail address of your own, and open the link on your phone.', 'Now test it. Invite a second email address of your own, and open the link on your phone.'),
    ],
  },
  {
    kind: 'list', after: 99, title: 'Before real people join',
    intro: ['Four things to do first', 'they protect the people in your church'],
    items: [
      { on: 1, head: 'Start a clean project', text: 'keep your practice copy separate' },
      { on: 2, head: 'Two trusted people hold the keys', text: 'in a password manager. Never in a chat or an e-mail' },
      { on: 3, head: 'Turn on the daily clean-up', text: 'docs/START-HERE.md, Step 6c' },
      { on: 4, head: 'Test a backup, and finish the checklist', text: 'docs/GOING-LIVE.md' },
    ],
    lines: [
      L('Please do not skip this part. It protects the people in your church.'),
      L('Start a clean project for your real members, separate from your practice copy.'),
      L('Choose two trusted people to look after the keys. Never send a key in a chat or an e-mail.', 'Choose two trusted people to look after the keys. Never send a key in a chat or an email.'),
      L('Turn on the daily clean-up, so that files people delete are really removed.', 'Turn on the daily clean up, so that files people delete are really removed.'),
      L('Make a backup, and test that you can restore it. Then finish the checklist called Going Live.'),
    ],
  },
  {
    kind: 'title', title: 'Well done', sub: 'Every step in writing:  docs/START-HERE.md',
    lines: [
      L('Well done. Your church now has its own app.', 'Well done. Your church now has its own application.'),
      L('If you get stuck, open the guide called Start Here. It has every step in writing, and a chapter for when something breaks.'),
    ],
  },
];
