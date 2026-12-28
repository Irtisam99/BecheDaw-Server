import express from "express";
import cors from "cors";
import {databaseMiddleware} from "./middleware/databaseMiddleware.ts";
import {errorHandler, notFound} from "./middleware/errorHandler.ts";
import {categoryRoutes} from "./modules/category/category.route.ts";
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

app.use("/categories",categoryRoutes);

// These two must stay last: they catch what the routes above did not handle.
app.use(notFound);
app.use(errorHandler);

export default app;