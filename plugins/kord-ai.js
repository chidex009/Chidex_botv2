module.exports=(chidex,helpers)=>{
 const ai=(cmd,pre)=>chidex({cmd,type:"ai"},async m=>{
  if(!m.args)return m.send("Ask something: +"+cmd+" your question");
  await helpers.askAI(m,pre+"\n"+m.args)});
 ai("openai","Answer clear and helpful.");
 ai("gpt","Answer clear and helpful, structured with short points.");
 ai("gemini","Answer fast and direct, key facts first.");
 ai("deepseek","Answer technical and precise, show reasoning briefly.");
 ai("llama","Answer friendly and conversational.");
};
