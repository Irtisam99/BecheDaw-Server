import express from "express";
import cors from "cors";
import {databaseMiddleware} from "./middleware/databaseMiddleware.ts";
const app=express();

app.use(cors({origin:process.env.CLIENT_URL}));
app.use(express.json());

app.get("/",(req,res)=>{
    res.send("Beche Daw Server is Running")
})

app.use(databaseMiddleware);

app.get("/test",(req,res)=>{
    res.json("Database connection is successful")
})
export default app;