// The second setup video: the same app, built with an AI assistant doing the
// typing. Same rules as build-your-own.mjs. Every message shown (`you`) is in
// docs/AI-SETUP-GUIDE.md word for word, for people to copy.
//
// The answers (`ai`) are examples, and the video says so. No product is shown,
// and none is said to be better.

const L = (cap, say = cap) => ({ cap, say });

export const scenes = [
  {
    kind: 'title',
    title: 'Build your church app with AI',
    sub: 'You decide. The AI does the typing.',
    lines: [
      L('Welcome. This video shows you how to build your own church app with the help of an AI assistant.', 'Welcome. This video shows you how to build your own church application, with the help of an artificial intelligence assistant.'),
      L('You say what you want in plain words. The assistant reads the project, explains each step, and types for you.'),
      L('If you would rather do each step yourself, watch the other video. Both lead to the same app.'),
    ],
  },
  {
    kind: 'list', after: 0, title: 'Who does what',
    items: [
      { on: 0, head: 'The AI', text: 'reads the project, explains it, types the commands, and looks for mistakes' },
      { on: 1, head: 'You', text: 'make the accounts, and type every password and key yourself' },
      { on: 2, head: 'You, again', text: 'check that it really works, and decide when it is ready' },
    ],
    lines: [
      L('The assistant reads the project, explains it, types the commands, and looks for mistakes.'),
      L('You make the accounts. And you type every password and every key yourself.'),
      L('You also check the result, and you decide when it is ready. That part always belongs to a person.'),
    ],
  },
  {
    step: 1, title: 'Get ready', kind: 'list',
    items: [
      { on: 0, head: 'An AI assistant that can open your files', text: 'for example Claude Code, Cursor or GitHub Copilot' },
      { on: 1, head: 'Node.js (version 22 or 24) and Git', text: 'from nodejs.org and git-scm.com' },
      { on: 2, head: 'Four free accounts', text: 'GitHub, Supabase, Vercel and Brevo' },
    ],
    lines: [
      L('Step 1. Choose an assistant that can open the files on your computer. An ordinary chat window cannot see them, so it has to guess.', 'Step one. Choose an assistant that can open the files on your computer. An ordinary chat window cannot see them, so it has to guess.'),
      L('Install Node.js and Git. Both are normal installers.', 'Install Node J S, and Git. Both are normal installers.'),
      L('Then make four free accounts: GitHub for the code, Supabase for the information, Vercel for the web address, and Brevo for the e-mails.', 'Then make four free accounts. Git Hub for the code, Supa base for the information, Ver sell for the web address, and Brevo for the emails.'),
    ],
  },
  {
    step: 2, title: 'Four rules before you start', kind: 'list',
    items: [
      { on: 0, head: 'Never put a password or a key in the chat', text: 'write <my key> instead' },
      { on: 1, head: 'Never give it your members’ information', text: 'no names, no messages, no photos' },
      { on: 2, head: 'Ask for the plan first', text: 'let it act only when you understand the plan' },
      { on: 3, head: 'Ask it to show you, not tell you', text: 'it can be wrong and still sound sure' },
    ],
    lines: [
      L('Step 2. Four rules. First: never put a password or a key in the chat. No assistant needs them.', 'Step two. Four rules. First, never put a password or a key in the chat. No assistant needs them.'),
      L('Second: never give it information about the people in your church.', 'Second, never give it information about the people in your church.'),
      L('Third: ask for the plan before it does anything. Reading a plan is quick. Undoing a mistake is slow.', 'Third, ask for the plan before it does anything. Reading a plan is quick. Undoing a mistake is slow.'),
      L('And fourth: ask it to show you, not just tell you. It can be wrong, and still sound very sure.', 'And fourth, ask it to show you, not just tell you. It can be wrong, and still sound very sure.'),
    ],
  },
  {
    step: 3, title: 'Let it read the project', kind: 'chat',
    intro: ['First, press Fork', 'on github.com, search for Open-Sentry-Beacon'],
    chat: [
      { on: 1, you: 'Download my copy of Open Sentry Beacon: github.com/<your-account>/Open-Sentry-Beacon. Read docs/START-HERE.md. Tell me in simple words what we will do, and in what order. Do not change anything yet.' },
      { on: 3, ai: 'We will start the app here, make a database, add you as the first Director, then put it online. Shall I begin?' },
    ],
    lines: [
      L('Step 3. On GitHub, open the project page and press the button called Fork. A fork is your own copy.', 'Step three. On Git Hub, open the project page, and press the button called fork. A fork is your own copy.'),
      L('Now open your assistant and send this message. Put your own GitHub name where it says your account.', 'Now open your assistant, and send this message. Put your own Git Hub name where it says your account.'),
      L('The last sentence matters most: do not change anything yet. You want to hear the plan first.', 'The last sentence matters most. Do not change anything yet. You want to hear the plan first.'),
      L('You will get an answer like this one. If something is not clear, ask. It never gets tired of questions.'),
    ],
  },
  {
    step: 4, title: 'See the app', kind: 'chat', url: 'localhost:3000',
    chat: [{ on: 0, you: 'Start the app on my computer with the sample people. Tell me the address to open, and what I should see.' }],
    shots: [{ on: 1, file: 'door' }, { on: 2, file: 'desk' }],
    lines: [
      L('Step 4. Ask it to start the app on your computer, and to tell you what you should see.', 'Step four. Ask it to start the app on your computer, and to tell you what you should see.'),
      L('Then look for yourself. Open localhost:3000 in your browser. This is the real app, with sample people.', 'Then look for yourself. Open local host, three thousand, in your browser. This is the real app, with sample people.'),
      L('Choose a person and look around. If your screen is different from what it told you, say so.'),
    ],
  },
  {
    step: 5, title: 'Connect the database', kind: 'chat',
    chat: [
      { on: 0, you: 'I made a new Supabase project. Guide me through connecting it, one step at a time. I will type every password and key myself, in my own terminal window.' },
      { on: 1, ai: 'Open a second terminal window in the same folder, and type:\nnpm run setup' },
    ],
    note: { on: 2, tone: 'stop', text: 'Passwords and keys: in your terminal. Never in the chat.' },
    lines: [
      L('Step 5. Make a new project at Supabase. This is where your church’s information will live. Then send this message.', 'Step five. Make a new project at Supa base. This is where the information of your church will live. Then send this message.'),
      L('It tells you what to type. You type it yourself, in a separate window called a terminal.'),
      L('That way your password and your keys never enter the chat. If one ever does, replace it straight away.'),
      L('It will also show you how to build the tables. Those are the shelves, and the rules about who may see what.'),
    ],
  },
  {
    step: 6, title: 'Make yourself the first Director', kind: 'chat',
    chat: [
      { on: 1, you: 'Help me become the first Director, the way docs/START-HERE.md says in Part 3, Step 4. Tell me what to click, and read the file with me before I run it.' },
      { on: 2, ai: 'In Supabase, open Authentication, then Users, and add yourself. Tick Auto Confirm User. Tell me when you are done.' },
    ],
    intro: ['The first person is you', 'everybody after you is invited'],
    lines: [
      L('Step 6. People join by invitation, so the first person has to be added by hand. That is you.', 'Step six. People join by invitation, so the first person has to be added by hand. That is you.'),
      L('Send this message. It points to the exact place in the guide, so the assistant does not have to guess.'),
      L('Do each step yourself, and answer when you are done. Then sign in to your own app.'),
    ],
  },
  {
    step: 7, title: 'Ask for proof', kind: 'chat',
    chat: [
      { on: 0, you: 'Show me that a Guide cannot read another Guide’s conversations. Include one check that should work, and one that should be refused. Show me the real result of both.' },
      { on: 1, ai: 'Own conversation: shown.\nAnother Guide’s conversation: refused.' },
    ],
    note: { on: 2, tone: 'stop', text: 'Never switch off a security rule to make an error go away.' },
    lines: [
      L('Step 7. This is the most important message in this video. Do not ask, is it safe? Ask it to prove it.', 'Step seven. This is the most important message in this video. Do not ask, is it safe. Ask it to prove it.'),
      L('You want to see two results. One thing that works, and one thing that is refused.'),
      L('And if it ever offers to loosen a security rule to make an error disappear, say no. That rule protects your people.'),
    ],
  },
  {
    step: 8, title: 'Put it on the internet', kind: 'chat',
    chat: [
      { on: 0, you: 'Guide me through putting it on Vercel, and then through invitations with Brevo. Stop after each step, and wait for me.' },
      { on: 2, you: 'Give me a list of things to try on my phone that would show me if something does not work.' },
    ],
    lines: [
      L('Step 8. Now give your app its own web address, and switch on the invitations.', 'Step eight. Now give your app its own web address, and switch on the invitations.'),
      L('Ask it to stop after each step and wait. That keeps you in control, and nothing goes by too fast.'),
      L('Then ask for a list of things to try, and try them on your own phone. Send yourself an invitation, and open the link.'),
    ],
  },
  {
    step: 9, title: 'When something goes wrong', kind: 'chat',
    chat: [
      { on: 0, you: 'This is the exact error: <paste it here>. Do not guess. Tell me how you will find the cause.' },
      { on: 1, you: 'Stop. Write down what you know for certain, and what you are only assuming.' },
    ],
    lines: [
      L('Step 9. Errors are normal. Copy the exact words of the error, and check that no password or key is in them.', 'Step nine. Errors are normal. Copy the exact words of the error, and check that no password or key is in them.'),
      L('If it keeps trying one thing after another, stop it with this message. It usually finds the real problem.'),
    ],
  },
  {
    kind: 'list', after: 99, title: 'Before real people join',
    intro: ['Now a person decides', 'not the assistant'],
    items: [
      { on: 1, head: 'Start a clean project', text: 'keep your practice copy separate' },
      { on: 2, head: 'Two trusted people hold the keys', text: 'in a password manager. Never in a chat or an e-mail' },
      { on: 3, head: 'Finish the checklist yourself', text: 'docs/GOING-LIVE.md' },
    ],
    lines: [
      L('Before real people join, a person must decide that it is ready. Not the assistant.'),
      L('Start a clean project for your real members, separate from your practice copy.'),
      L('Choose two trusted people to look after the keys.'),
      L('Then go through the checklist called Going Live yourself, one line at a time, and test that a backup can be restored.'),
    ],
  },
  {
    kind: 'title', title: 'Well done', sub: 'Copy every message from:  docs/AI-SETUP-GUIDE.md',
    lines: [
      L('Well done. You built your church’s own app, and you understand how it works.', 'Well done. You built an application for your own church, and you understand how it works.'),
      L('Every message in this video is written down in the guide, ready to copy.'),
    ],
  },
];
