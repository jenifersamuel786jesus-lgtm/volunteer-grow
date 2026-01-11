const { jsPDF } = window.jspdf;
let app=document.getElementById("app");

let volunteers=JSON.parse(localStorage.getItem("volunteers"))||[];
let orgs=JSON.parse(localStorage.getItem("orgs"))||[];
let events=JSON.parse(localStorage.getItem("events"))||[];
let currentUser=null;

/* ---------- HOME ---------- */
function home(){
app.innerHTML=`
<div class="center card">
<h1>Volunteer & Grow</h1>
<p>Volunteer with skills. Grow through impact.</p>
<button onclick="volLogin()">Volunteer</button>
<button onclick="orgLogin()">Organization</button>
</div>`;
}

/* ---------- VOLUNTEER ---------- */
function volLogin(){
app.innerHTML=`
<div class="center card">
<h2>Volunteer Login</h2>
<input id="email" placeholder="Email">
<input id="password" type="password" placeholder="Password">
<button onclick="volAuth()">Login</button>
<p onclick="volSignup()" style="cursor:pointer;color:green">New user? Sign up</p>
</div>`;
}

function volSignup(){
app.innerHTML=`
<div class="center card">
<h2>Volunteer Signup</h2>
<input id="name" placeholder="Name">
<input id="email" placeholder="Email">
<input id="skills" placeholder="Skills">
<input id="password" type="password">
<input id="photo" placeholder="Profile Image URL">
<button onclick="saveVol()">Register</button>
</div>`;
}

function saveVol(){
volunteers.push({
name:document.getElementById('name').value,
email:document.getElementById('email').value,
skills:document.getElementById('skills').value,
password:document.getElementById('password').value,
photo:document.getElementById('photo').value||"https://via.placeholder.com/100",
badges:[]
});
localStorage.setItem("volunteers",JSON.stringify(volunteers));
volLogin();
}

function volAuth(){
let v=volunteers.find(x=>x.email===document.getElementById('email').value&&x.password===document.getElementById('password').value);
if(!v)return alert("Invalid login");
currentUser=v;
volDashboard("events");
}

function volDashboard(view){
app.innerHTML=`
<div class="layout">
<div class="sidebar">
<img src="${currentUser.photo}">
<h3>${currentUser.name}</h3>
<p>${currentUser.skills}</p>
<div>
<h4>Badges:</h4>
${currentUser.badges.length ? currentUser.badges.map(b=>`<span class="badge">${b}</span>`).join("") : "None yet"}
</div>
<button onclick="volDashboard('events')">Events</button>
<button onclick="volDashboard('cert')">Certificates</button>
<button onclick="volDashboard('profile')">Edit Profile</button>
<button onclick="home()">Logout</button>
</div>
<div class="main" id="content"></div>
</div>`;

if(view==="events")showEvents();
if(view==="cert")showCertificates();
if(view==="profile")editVolProfile();
}

function showEvents(){
let content = document.getElementById('content');
content.innerHTML="<h2>Events</h2>"+events.map((e,i)=>{
let applied=e.volunteers.some(v=>v.email===currentUser.email);
let full=e.volunteers.length>=e.maxVol;

return`
<div class="event">
<img src="${e.image}">
<div>
<h4>${e.title}</h4>
<p>Org: ${e.orgName}</p>
<p>${e.volunteers.length}/${e.maxVol} slots</p>
<button ${applied||full?"disabled":""} onclick="applyEvent(${i})">
${applied?"Applied":"Apply"}
</button>
</div>
</div>`;
}).join("");
}

function applyEvent(i){
let content = document.getElementById('content');
content.innerHTML += `
<div id="applyModal" style="position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;z-index:1000;">
<div class="card" style="max-width:500px;width:100%;">
<h3>Apply for ${events[i].title}</h3>
<textarea id="motivation" placeholder="Why do you want to volunteer for this event?" rows="5"></textarea>
<button onclick="submitApplication(${i})">Submit Application</button>
<button onclick="closeModal()">Cancel</button>
</div>
</div>`;
}

function submitApplication(i){
let motivation = document.getElementById('motivation').value;
if(!motivation.trim()) return alert("Please provide a motivation.");
events[i].volunteers.push({email:currentUser.email,status:"pending",motivation:motivation});
localStorage.setItem("events",JSON.stringify(events));
closeModal();
volDashboard("events");
}

function closeModal(){
document.getElementById('applyModal').remove();
}

function showProgress(){
let content = document.getElementById('content');
let applied=0,completed=0;
events.forEach(e=>{
e.volunteers.forEach(v=>{
if(v.email===currentUser.email){
applied++;
if(e.status==="Completed"&&v.status==="approved")completed++;
}
});
});
let percent=applied?Math.round((completed/applied)*100):0;
content.innerHTML=`
<h2>Progress</h2>
<div class="progress-bar">
<div class="progress" style="width:${percent}%">${percent}%</div>
</div>
<p>${completed} completed of ${applied} applied</p>`;
}

function showCertificates(){
let content = document.getElementById('content');
let done=events.filter(e=>e.status==="Completed"&&
e.volunteers.some(v=>v.email===currentUser.email&&v.status==="completed"));

content.innerHTML=done.length?done.map(e=>`
<div class="card">
<h3>${e.title}</h3>
<button onclick="downloadPDF('${e.title}')">Download Certificate</button>
</div>`).join(""):"No certificates yet";
}

function downloadPDF(title){
let event = events.find(e => e.title === title);
let orgName = event ? event.orgName : "Organization";
let date = new Date().toLocaleDateString();

let pdf = new jsPDF('l', 'mm', 'a4'); // Landscape
pdf.setFontSize(24);
pdf.text("Certificate of Volunteering", 148, 40, { align: 'center' });

// Border
pdf.setLineWidth(2);
pdf.rect(20, 20, 257, 170);

// Content
pdf.setFontSize(16);
pdf.text("This certifies that", 148, 70, { align: 'center' });
pdf.setFontSize(22);
pdf.text(currentUser.name, 148, 95, { align: 'center' });
pdf.setFontSize(14);
pdf.text("has successfully completed", 148, 120, { align: 'center' });
pdf.setFontSize(18);
pdf.text(title, 148, 145, { align: 'center' });
pdf.setFontSize(12);
pdf.text(`Organized by: ${orgName}`, 148, 165, { align: 'center' });
pdf.text(`Date: ${date}`, 148, 180, { align: 'center' });

// Signature line
pdf.line(100, 200, 196, 200);
pdf.text("Signature", 148, 215, { align: 'center' });

pdf.save(title + "_Certificate.pdf");
}

function editVolProfile(){
content.innerHTML=`
<h2>Edit Profile</h2>
<input id="n" value="${currentUser.name}">
<input id="s" value="${currentUser.skills}">
<input id="p" value="${currentUser.photo}">
<button onclick="saveVolProfile()">Save</button>`;
}

function saveVolProfile(){
currentUser.name=document.getElementById('n').value;
currentUser.skills=document.getElementById('s').value;
currentUser.photo=document.getElementById('p').value;
localStorage.setItem("volunteers",JSON.stringify(volunteers));
volDashboard("profile");
}

/* ---------- ORGANIZATION ---------- */
function orgLogin(){
app.innerHTML=`
<div class="center card">
<h2>Organization Login</h2>
<input id="email">
<input id="password" type="password">
<button onclick="orgAuth()">Login</button>
<p onclick="orgSignup()" style="cursor:pointer;color:green">New org? Register</p>
</div>`;
}

function orgSignup(){
app.innerHTML=`
<div class="center card">
<h2>Organization Signup</h2>
<input id="name">
<input id="email">
<input id="password" type="password">
<button onclick="saveOrg()">Register</button>
</div>`;
}

function saveOrg(){
orgs.push({name:document.getElementById('name').value,email:document.getElementById('email').value,password:document.getElementById('password').value});
localStorage.setItem("orgs",JSON.stringify(orgs));
orgLogin();
}

function orgAuth(){
let o=orgs.find(x=>x.email===email.value&&x.password===password.value);
if(!o)return alert("Invalid");
currentUser=o;
orgDashboard();
}

function orgDashboard(){
app.innerHTML=`
<div class="layout">
<div class="sidebar">
<h3>${currentUser.name}</h3>
<button onclick="orgDashboard()">Events</button>
<button onclick="editOrg()">Edit Profile</button>
<button onclick="home()">Logout</button>
</div>
<div class="main" id="content"></div>
</div>`;

let content = document.getElementById('content');
content.innerHTML=`
<h2>Create Event</h2>
<input id="title" placeholder="Title">
<input id="skill" placeholder="Skill">
<input id="maxVol" placeholder="Max Volunteers">
<input id="image" placeholder="Image URL">
<button onclick="addEvent()">Post</button>

<h2>Manage Events</h2>`+
events.filter(e=>e.orgName===currentUser.name).map((e,i)=>`
<div class="card">
<h3>${e.title}</h3>
${e.volunteers.map((v,vi)=>`
<p>${v.email} - ${v.status}
${v.status==="pending"?`
<button onclick="accept(${i},${vi})">Accept</button>
<button onclick="reject(${i},${vi})">Reject</button>`:""}
${v.status==="accepted"?`
<button onclick="complete(${i},${vi})">Completed</button>`:""}
</p>`).join("")}
</div>`).join("");
}

function editOrg(){
content.innerHTML=`
<h2>Edit Organization</h2>
<input id="n" value="${currentUser.name}">
<button onclick="saveOrgProfile()">Save</button>`;
}

function saveOrgProfile(){
currentUser.name=n.value;
localStorage.setItem("orgs",JSON.stringify(orgs));
orgDashboard();
}

function addEvent(){
events.push({
title:title.value,
skill:skill.value,
maxVol:+maxVol.value,
image:image.value||"https://via.placeholder.com/80",
orgName:currentUser.name,
status:"Open",
volunteers:[]
});
localStorage.setItem("events",JSON.stringify(events));
orgDashboard();
}

function approve(i,vi){
events[i].volunteers[vi].status="approved";
events[i].status="Completed";
// Add badge to volunteer
let vol = volunteers.find(v => v.email === events[i].volunteers[vi].email);
if(vol && !vol.badges.includes(events[i].skill)){
vol.badges.push(events[i].skill);
localStorage.setItem("volunteers",JSON.stringify(volunteers));
}
localStorage.setItem("events",JSON.stringify(events));
orgDashboard();
}

function reject(i,vi){
events[i].volunteers[vi].status="rejected";
localStorage.setItem("events",JSON.stringify(events));
orgDashboard();
}

function accept(i,vi){
events[i].volunteers[vi].status="accepted";
localStorage.setItem("events",JSON.stringify(events));
orgDashboard();
}

function complete(i,vi){
events[i].volunteers[vi].status="completed";
events[i].status="Completed";
// Add badge to volunteer
let vol = volunteers.find(v => v.email === events[i].volunteers[vi].email);
if(vol && !vol.badges.includes(events[i].skill)){
vol.badges.push(events[i].skill);
localStorage.setItem("volunteers",JSON.stringify(volunteers));
}
localStorage.setItem("events",JSON.stringify(events));
orgDashboard();
}

home();
