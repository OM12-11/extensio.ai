//import dependency
const express=require('express');
const OpenAI=require('openai');

require('dotenv').config(); // to load environment variables from .env file
const fs=require ('fs'); // to check if the file is created or not
const path=require('path'); // to handle file paths

const archiver=require('archiver'); // to create a zip file for the extension



//for server response\request
const app=express();
const port=3004;

//prompt to json format
app.use(express.json());

//link to OpenAI
const client= new OpenAI({
    apikey: process.env.OPENAI_API_KEY
});

//recieve the prompt
app.post('/generate', async(req,res))
{
    try
    {
        //input of prompt
        const {prompt}=req.body;
        //if the prompt is empty or not 
        if(!prompt)
        {
            return res.status(400).json({
                error: "prompt is required"
            });
        }
        //response stored in open ai (system instruction and prompt storing)
        const response= await client.chat.completions.create({
            model: "openai-2024-06-01",
            messages: [
                {
                    role:"system",
                    content: `
                            You are an expert Chrome Extension developer.

                            Return ONLY a valid JSON object.
                            Do NOT include explanations, markdown, or text outside JSON.

                            Format strictly like:
                            {
                            "manifest.json": "...",
                            "popup.html": "...",
                            "popup.js": "...",
                            "background.js": "..."
                            }
                            `
                },
                {
                    role:"user",
                    content:prompt
                }
            ]

        });
        const output= JSON.parse(response.choices[0].message);
        //generated code files to back to client
        let files;
        try {
        files = JSON.parse(output);
        } catch (e) {
        return res.status(500).json({ error: "Invalid JSON from AI" });
        } 
        res.json({files});
    }catch(error)    {
        console.error("Error generating code:", error);
        res.status(500).json({
            error: "An error occurred while generating code."
        });
    }
}

//loop through each file to create the file and write the content
for(const [filename,code]of Object.entries(files))
{
    const filepath=path.join(dir, filename);
    fs.writeFileSync(filepath, code,"utf8");
}


const dir=path.join(__dirname, 'my_extension'); // to create a directory for the extension files)
if(!fs.existsSync(dir))
{
    fs.mkdirSync(dir);
}

app.use(express.static(path.join(__dirname)));

//zip file creation 
const zippath=path.join(__dirname, 'my_extension.zip');
const outputstream =fs.createWriteStream(zippath);
const achrive=archiver('zip',{
    zlib:{level:9}
});

//zip ready--> send to user
outputstream.on('close', ()=>{
    res.download(zippath);
});

//zip error handling
archiver.on('error', (err)=>{
    throw err;
});

archiver.pipe(outputstream);

archiver.directory(dir, false);

archiver.finalize();

res.download(zippath);

//server listening
app.listen(port,()=>{
    console.log(`Server is running on port ${port}`);
});

