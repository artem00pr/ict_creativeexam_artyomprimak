const { MongoClient } = require('mongodb');

const client = new MongoClient('mongodb://localhost:27017');
const db = client.db('lms');
const collection = db.collection('roles');

module.exports = {
  async getAll() {
    return await collection.find().toArray();
  },

  async create(role) {
    await collection.insertOne(role);
  },

  async update(id, role) {
    await collection.updateOne(
      { id: Number(id) },
      { $set: role }
    );
  },

  async delete(id) {
    await collection.deleteOne({ id: Number(id) });
  }
};
