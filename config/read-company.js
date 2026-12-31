const { existsSync, readFileSync } = require("node:fs");
const { join } = require("node:path");

const inProject = (file) => join(__dirname, "..", file);

const OWN_FILE = "company.json";

exports.isOwn = existsSync(inProject(OWN_FILE));

exports.readCompany = () => {
  if (!exports.isOwn && process.env.COMPANY_FILE === "required") {
    throw new Error(`${OWN_FILE} is missing, and this build does not take the example company.`);
  }
  return JSON.parse(readFileSync(inProject(exports.isOwn ? OWN_FILE : "config/northwind.json"), "utf8"));
};

exports.hasFile = (file) => existsSync(inProject(file));
