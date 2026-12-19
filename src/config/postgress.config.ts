require('dotenv').config();
export const postgressDbConfig = () => ({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  db: process.env.DB_DATABASE,
  pass: process.env.DB_PASSWORD,
  user: process.env.DB_USERNAME,
});
