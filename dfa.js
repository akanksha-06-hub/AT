const keywords = ["int","float","char","if","else","while","return","for"];
const operators = ["+","-","*","/","=","=="];
const symbols = [";",",","(",")","{","}"];

function runDFA(){

let str = document.getElementById("inputText").value.trim();

if(str===""){
show(false,"EMPTY","q0");
return;
}

if(keywords.includes(str)){
keywordPath(str);
return;
}

if(operators.includes(str)){
operatorPath(str);
return;
}

if(symbols.includes(str)){
symbolPath(str);
return;
}

if(/^[0-9]+$/.test(str)){
numberPath(str);
return;
}

if(/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(str)){
identifierPath(str);
return;
}

if(/^[a-zA-Z_][a-zA-Z0-9_]*(\s*[\+\-\*\/]\s*[a-zA-Z0-9_]+)+$/.test(str)){
expressionPath(str);
return;
}

show(false,"INVALID","q0 → qd");
}

/* IDENTIFIER DFA */
function identifierPath(str){

let state="q0";
let path="q0";

for(let ch of str){

if(state==="q0"){
state=/[a-zA-Z_]/.test(ch)?"q1":"qd";
}
else if(state==="q1"){
state=/[a-zA-Z0-9_]/.test(ch)?"q1":"qd";
}

path+=" → "+state;
}

show(state==="q1","IDENTIFIER",path);
}

/* NUMBER DFA */
function numberPath(str){

let path="q0";
let state="q0";

for(let ch of str){
state=/[0-9]/.test(ch)?"q1":"qd";
path+=" → "+state;
}

show(state==="q1","NUMBER",path);
}

/* KEYWORD DFA */
function keywordPath(str){

let path="q0";

for(let i=0;i<str.length;i++){
path+=" → q"+(i+1);
}

show(true,"KEYWORD",path);
}

/* OPERATOR DFA */
function operatorPath(str){

let path="q0";

for(let i=0;i<str.length;i++){
path+=" → q"+(i+1);
}

show(true,"OPERATOR",path);
}

/* SYMBOL DFA */
function symbolPath(str){
show(true,"SYMBOL","q0 → q1");
}

/* EXPRESSION DFA */
function expressionPath(str){

let path="q0";
let state="q1";

for(let ch of str){

if(/[a-zA-Z0-9_]/.test(ch)){
path+=" → q1";
}
else if(/[\+\-\*\/]/.test(ch)){
path+=" → q2";
}
}

show(true,"EXPRESSION",path);
}

function show(valid,type,path){

document.getElementById("result").innerHTML =
valid ? "✔ Accepted : "+type : "✘ Rejected : "+type;

document.getElementById("path").innerHTML =
"Path : "+path;

animatePath(path, valid);
}

function animatePath(path, valid){

let states = ["q0","q1","q2","qd"];

states.forEach(id=>{
let el=document.getElementById(id);
el.classList.remove("active-state","accept-glow","dead-glow");
});

let arr = path.split("→").map(x=>x.trim());

arr.forEach((state,index)=>{

setTimeout(()=>{

states.forEach(id=>{
document.getElementById(id).classList.remove("active-state");
});

if(document.getElementById(state)){
document.getElementById(state).classList.add("active-state");
}

if(index===arr.length-1){

if(valid && state!=="qd"){
document.getElementById(state).classList.add("accept-glow");
}

if(state==="qd"){
document.getElementById(state).classList.add("dead-glow");
}

}

}, index*700);

});
}