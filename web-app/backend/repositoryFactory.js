const postgresRepo = require('./repositories/postgresRepository');
const mongoRepo = require('./repositories/mongoRepository');

let mode = 'postgres';

function setMode(newMode) {
  mode = newMode;
}

function getRepository() {
  return mode === 'mongo' ? mongoRepo : postgresRepo;
}

module.exports = { setMode, getRepository };
