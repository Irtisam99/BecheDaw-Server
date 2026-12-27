import "dotenv/config";
import app from "./src/app.ts";

const port=process.env.PORT || 8000;

app.listen(port,()=>{
    console.log(`Server is running on port ${port}`)
})