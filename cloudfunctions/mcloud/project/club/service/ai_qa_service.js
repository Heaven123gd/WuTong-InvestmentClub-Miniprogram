/**
 * Notes: AI问答服务层
 * Ver : CCMiniCloud Framework 2.0.1 ALL RIGHTS RESERVED BY cclinux0730 (wechat)
 * Date: 2025-11-12
 */

const BaseProjectService = require('./base_project_service.js');
const AiQaModel = require('../model/ai_qa_model.js');
const UserModel = require('../model/user_model.js');
const timeUtil = require('../../../framework/utils/time_util.js');
const dataUtil = require('../../../framework/utils/data_util.js');

class AiQaService extends BaseProjectService {

	/**
	 * 提交问题并获取AI回答
	 * 注意：实际的AI调用在前端完成，这里只负责保存记录
	 */
	async askQuestion(userId, question, answer, responseTime = 0, tokens = 0) {
		console.log('askQuestion - userId:', userId, 'question:', question);

		// 参数验证
		if (!question || question.trim().length === 0) {
			this.AppError('问题不能为空');
		}

		if (question.length > 500) {
			this.AppError('问题长度不能超过500字');
		}

		// 敏感词过滤
		if (!this._checkSensitiveWords(question)) {
			this.AppError('问题包含敏感词，请重新输入');
		}

		// 频率限制检查 - 已移除，允许无限次提问
		// let canAsk = await this._checkRateLimit(userId);
		// if (!canAsk) {
		// 	this.AppError('今日提问次数已达上限（50次），请明天再试');
		// }

		// 获取用户信息
		let user = await UserModel.getOne({ USER_MINI_OPENID: userId });
		let userName = user ? user.USER_NAME : '未知用户';

		// 生成唯一ID
		let aiQaId = dataUtil.genRandomString(15);

		// 保存问答记录
		let data = {
			AI_QA_ID: aiQaId,
			AI_QA_USER_ID: userId,
			AI_QA_USER_NAME: userName,
			AI_QA_QUESTION: question.trim(),
			AI_QA_ANSWER: answer || '',
			AI_QA_MODEL: 'coze',
			AI_QA_TOKENS: tokens,
			AI_QA_STATUS: AiQaModel.STATUS.COMM,
			AI_QA_RESPONSE_TIME: responseTime,
			AI_QA_VIEW_CNT: 1,
		};

		let id = await AiQaModel.insert(data);

		return {
			id,
			aiQaId,
			question: data.AI_QA_QUESTION,
			answer: data.AI_QA_ANSWER,
			addTime: data.AI_QA_ADD_TIME
		};
	}

	/**
	 * 获取我的问答历史列表
	 */
	async getMyQaList(userId, {
		search, // 搜索关键词
		sortType, // 搜索菜单
		sortVal, // 搜索菜单
		orderBy, // 排序
		page,
		size,
		isTotal = true,
		oldTotal
	}) {
		orderBy = orderBy || {
			'AI_QA_ADD_TIME': 'desc'
		};
		let fields = '*';

		let where = {
			AI_QA_USER_ID: userId,
			AI_QA_STATUS: AiQaModel.STATUS.COMM
		};

		if (search && search.trim()) {
			where['AI_QA_QUESTION'] = {
				$regex: '.*' + search.trim(),
				$options: 'i'
			};
		}

		// 按收藏筛选
		if (sortType && sortType === 'fav') {
			where['AI_QA_IS_FAV'] = Number(sortVal);
		}

		// 按评分筛选
		if (sortType && sortType === 'rating') {
			where['AI_QA_RATING'] = Number(sortVal);
		}

		return await AiQaModel.getList(where, fields, orderBy, page, size, isTotal, oldTotal);
	}

	/**
	 * 获取问答详情
	 */
	async getQaDetail(userId, id) {
		let where = {
			_id: id,
			AI_QA_USER_ID: userId,
			AI_QA_STATUS: AiQaModel.STATUS.COMM
		};

		let qa = await AiQaModel.getOne(where);
		if (!qa) {
			this.AppError('问答记录不存在');
		}

		// 增加查看次数
		await AiQaModel.inc(id, 'AI_QA_VIEW_CNT', 1);

		return qa;
	}

	/**
	 * 收藏/取消收藏问答
	 */
	async toggleFav(userId, id) {
		let where = {
			_id: id,
			AI_QA_USER_ID: userId,
			AI_QA_STATUS: AiQaModel.STATUS.COMM
		};

		let qa = await AiQaModel.getOne(where);
		if (!qa) {
			this.AppError('问答记录不存在');
		}

		let isFav = qa.AI_QA_IS_FAV === 1 ? 0 : 1;

		await AiQaModel.edit(id, {
			AI_QA_IS_FAV: isFav,
			AI_QA_EDIT_TIME: timeUtil.time()
		});

		return {
			isFav,
			message: isFav ? '收藏成功' : '取消收藏成功'
		};
	}

	/**
	 * 评分问答
	 */
	async rateQa(userId, id, rating) {
		if (rating < 0 || rating > 5) {
			this.AppError('评分必须在0-5之间');
		}

		let where = {
			_id: id,
			AI_QA_USER_ID: userId,
			AI_QA_STATUS: AiQaModel.STATUS.COMM
		};

		let qa = await AiQaModel.getOne(where);
		if (!qa) {
			this.AppError('问答记录不存在');
		}

		await AiQaModel.edit(id, {
			AI_QA_RATING: rating,
			AI_QA_EDIT_TIME: timeUtil.time()
		});

		return {
			rating,
			message: '评分成功'
		};
	}

	/**
	 * 删除问答记录
	 */
	async delQa(userId, id) {
		let where = {
			_id: id,
			AI_QA_USER_ID: userId
		};

		let qa = await AiQaModel.getOne(where);
		if (!qa) {
			this.AppError('问答记录不存在');
		}

		// 软删除
		await AiQaModel.edit(id, {
			AI_QA_STATUS: AiQaModel.STATUS.DEL,
			AI_QA_EDIT_TIME: timeUtil.time()
		});

		return {
			message: '删除成功'
		};
	}

	/**
	 * 检查敏感词
	 */
	_checkSensitiveWords(text) {
		// 敏感词列表（可以从配置文件或数据库读取）
		const sensitiveWords = [
			'政治', '暴力', '色情', '赌博', '毒品',
			'反动', '邪教', '恐怖', '分裂', '造谣'
		];

		for (let word of sensitiveWords) {
			if (text.includes(word)) {
				return false;
			}
		}
		return true;
	}

	/**
	 * 检查频率限制 - 已禁用，允许无限次提问
	 */
	async _checkRateLimit(userId) {
		// 频率限制已移除，始终返回true
		return true;

		// 原有逻辑（已注释）：
		// let today = new Date();
		// today.setHours(0, 0, 0, 0);
		// let todayTimestamp = Math.floor(today.getTime() / 1000);
		// let count = await AiQaModel.count({
		// 	AI_QA_USER_ID: userId,
		// 	AI_QA_ADD_TIME: { $gte: todayTimestamp }
		// });
		// return count < 50;
	}

	/**
	 * 获取今日剩余提问次数 - 已禁用，返回无限制
	 */
	async getRemainingQuota(userId) {
		// 返回无限制的配额
		return {
			total: 999999,
			used: 0,
			remaining: 999999
		};

		// 原有逻辑（已注释）：
		// let today = new Date();
		// today.setHours(0, 0, 0, 0);
		// let todayTimestamp = Math.floor(today.getTime() / 1000);
		// let count = await AiQaModel.count({
		// 	AI_QA_USER_ID: userId,
		// 	AI_QA_ADD_TIME: { $gte: todayTimestamp }
		// });
		// return {
		// 	total: 50,
		// 	used: count,
		// 	remaining: Math.max(0, 50 - count)
		// };
	}
}

module.exports = AiQaService;

