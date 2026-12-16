
require('dotenv').config();

const mongoose = require('mongoose');
const { Ninja } = require('./models/ninja');
const data = require('./data').data;

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ninja_world';

async function syncData() {
  try {
    await mongoose.connect(uri);

    console.log('Подключение к MongoDB успешно.');
    console.log('Записей для обработки:', data.length);

    const operations = data.map(item => ({
      updateOne: {
        filter: { nick: item.nick },
        update: { $set: item },
        upsert: true
      }
    }));

    if (operations.length > 0) {
      await Ninja.bulkWrite(operations);
    }

    console.log('Импорт завершён!');
    console.log('Всего записей в базе:', await Ninja.countDocuments());
  } catch (error) {
    console.error('Ошибка импорта:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

syncData();
