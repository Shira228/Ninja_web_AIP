
const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

const checkAuth = require('../middlewares/checkAuth');

const {
  TrainingGoal,
  TrainingSession,
  TrainingNote
} = require('../models/Training');

const directions = [
  'Физическая подготовка',
  'Наблюдательность',
  'Ориентирование',
  'Исторические знания',
  'Дисциплина',
  'Другое'
];

function setFlash(req, type, message) {
  req.session.flash = { type, message };
}

// Все маршруты тренировочного зала требуют авторизации.
router.use(checkAuth);

// Главная страница тренировочного зала.
router.get('/training', async (req, res, next) => {
  try {
    const userId = req.session.user.id;

    const [goals, sessions, notes, sessionCount, durationResult] =
      await Promise.all([
        TrainingGoal.find({ userId }).sort({ createdAt: -1 }).lean(),
        TrainingSession.find({ userId }).sort({ completedAt: -1 }).limit(20).lean(),
        TrainingNote.find({ userId }).sort({ createdAt: -1 }).limit(20).lean(),
        TrainingSession.countDocuments({ userId }),
        TrainingSession.aggregate([
          { $match: { userId: new mongoose.Types.ObjectId(userId) } },
          { $group: { _id: null, total: { $sum: '$durationMinutes' } } }
        ])
      ]);

    const activeGoals = goals.filter(goal => goal.status === 'active').length;
    const completedGoals = goals.filter(goal => goal.status === 'completed').length;
    const totalMinutes = durationResult[0]?.total || 0;

    res.render('training', {
      title: 'Тренировочный зал',
      goals,
      sessions,
      notes,
      stats: {
        sessionCount,
        activeGoals,
        completedGoals,
        totalMinutes
      },
      directions
    });
  } catch (error) {
    next(error);
  }
});

// Создание цели.
router.post('/training/goals', async (req, res, next) => {
  try {
    const title = String(req.body.title || '').trim();
    const description = String(req.body.description || '').trim();
    const direction = String(req.body.direction || 'Другое');

    if (!title || title.length > 100) {
      setFlash(req, 'warning', 'Название цели должно содержать от 1 до 100 символов.');
      return res.redirect('/training');
    }

    if (description.length > 500 || !directions.includes(direction)) {
      setFlash(req, 'warning', 'Проверь описание и направление цели.');
      return res.redirect('/training');
    }

    await TrainingGoal.create({
      userId: req.session.user.id,
      title,
      description,
      direction
    });

    setFlash(req, 'success', 'Новая цель добавлена в твой свиток.');
    res.redirect('/training');
  } catch (error) {
    next(error);
  }
});

// Изменение статуса цели.
router.post('/training/goals/:id/toggle', async (req, res, next) => {
  try {
    const userId = req.session.user.id;
    const goalId = req.params.id;

    if (!mongoose.isValidObjectId(goalId)) {
      setFlash(req, 'warning', 'Цель не найдена.');
      return res.redirect('/training');
    }

    const goal = await TrainingGoal.findOne({
      _id: goalId,
      userId
    });

    if (!goal) {
      setFlash(req, 'warning', 'Цель не найдена.');
      return res.redirect('/training');
    }

    if (goal.status === 'active') {
      goal.status = 'completed';
      goal.completedAt = new Date();
    } else {
      goal.status = 'active';
      goal.completedAt = null;
    }

    await goal.save();

    setFlash(req, 'success', 'Статус цели обновлён.');
    res.redirect('/training');
  } catch (error) {
    next(error);
  }
});

// Удаление цели.
router.post('/training/goals/:id/delete', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      setFlash(req, 'warning', 'Цель не найдена.');
      return res.redirect('/training');
    }

    await TrainingGoal.deleteOne({
      _id: req.params.id,
      userId: req.session.user.id
    });

    setFlash(req, 'success', 'Цель удалена.');
    res.redirect('/training');
  } catch (error) {
    next(error);
  }
});

// Добавление завершённого занятия.
router.post('/training/sessions', async (req, res, next) => {
  try {
    const title = String(req.body.title || '').trim();
    const direction = String(req.body.direction || 'Другое');
    const notes = String(req.body.notes || '').trim();
    const durationMinutes = Number(req.body.durationMinutes);

    if (
      !title ||
      title.length > 100 ||
      !Number.isInteger(durationMinutes) ||
      durationMinutes < 1 ||
      durationMinutes > 1440 ||
      !directions.includes(direction) ||
      notes.length > 1000
    ) {
      setFlash(req, 'warning', 'Проверь данные занятия. Продолжительность должна быть от 1 до 1440 минут.');
      return res.redirect('/training');
    }

    await TrainingSession.create({
      userId: req.session.user.id,
      title,
      direction,
      durationMinutes,
      notes
    });

    setFlash(req, 'success', 'Занятие записано в историю тренировок.');
    res.redirect('/training');
  } catch (error) {
    next(error);
  }
});

// Добавление личной заметки.
router.post('/training/notes', async (req, res, next) => {
  try {
    const title = String(req.body.title || '').trim();
    const content = String(req.body.content || '').trim();

    if (
      !title ||
      title.length > 100 ||
      !content ||
      content.length > 3000
    ) {
      setFlash(req, 'warning', 'Проверь название и содержание заметки.');
      return res.redirect('/training');
    }

    await TrainingNote.create({
      userId: req.session.user.id,
      title,
      content
    });

    setFlash(req, 'success', 'Заметка сохранена.');
    res.redirect('/training');
  } catch (error) {
    next(error);
  }
});

// Удаление заметки.
router.post('/training/notes/:id/delete', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      setFlash(req, 'warning', 'Заметка не найдена.');
      return res.redirect('/training');
    }

    await TrainingNote.deleteOne({
      _id: req.params.id,
      userId: req.session.user.id
    });

    setFlash(req, 'success', 'Заметка удалена.');
    res.redirect('/training');
  } catch (error) {
    next(error);
  }
});

module.exports = router;
