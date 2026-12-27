import express from "express";
import cors from "cors";

const app=express();

app.use(cors({origin:process.env.CLIENT_URL}));
app.use(express.json());

app.get("/",(req,res)=>{
    res.send("Beche Daw Server is Running")
})

export default app;