require("dotenv").config();
const connectDB = require("./src/db/db.js");
const app = require("./src/app.js");
const PORT = process.env.PORT || 5000;

connectDB();

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
