import { MongoClient } from 'mongodb'

async function createIndexes() {
  const uri = 'mongodb://localhost:27017/'
  const client = new MongoClient(uri)

  try {
    await client.connect()
    const database = client.db('genai')
    const collection = database.collection('sales')
    const result = await collection.createIndexes([
      { key: { id: 1 }, name: 'id_1' },
      { key: { saleDate: 1 }, name: 'saleDate_1' },
      { key: { storeLocation: 1 }, name: 'storeLocation_1' },
      { key: { couponUsed: 1 }, name: 'couponUsed_1' },
      { key: { purchaseMethod: 1 }, name: 'purchaseMethod_1' },
      { key: { 'items.name': 1 }, name: 'items.name' },
      { key: { 'items.price': 1 }, name: 'items.price' },
      { key: { 'items.quantity': 1 }, name: 'items.quantity' },
      { key: { 'items.tags': 1 }, name: 'items.tags' },
      { key: { 'customer.age': 1 }, name: 'customer.age' },
      { key: { 'customer.satisfaction': 1 }, name: 'customer.satisfaction' },
      { key: { 'customer.email': 1 }, name: 'customer.email' }
    ])

    console.log(`Indexes created successfully = ${result}`)
  } catch (error) {
    console.error('Error creating indexes:', error)
  } finally {
    await client.close()
  }
}

createIndexes()