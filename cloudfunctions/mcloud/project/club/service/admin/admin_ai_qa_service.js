/**
 * Notes: 管理员AI问答服务层
 * Ver : CCMiniCloud Framework 2.0.1 ALL RIGHTS RESERVED BY cclinux0730 (wechat)
 * Date: 2025-11-12
 */

const BaseProjectAdminService = require('./base_project_admin_service.js');
const AiQaModel = require('../../model/ai_qa_model.js');
const timeUtil = require('../../../../framework/utils/time_util.js');

class AdminAiQaService extends BaseProjectAdminService {

	/**
	 * 获取问答列表（管理员）
	 */
	async getAdminQaList({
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

		let where = {};

		// 搜索关键词
		if (search && search.trim()) {
			where['AI_QA_QUESTION'] = {
				$regex: '.*' + search.trim(),
				$options: 'i'
			};
		}

		// 按状态筛选
		if (sortType && sortType === 'status') {
			where['AI_QA_STATUS'] = Number(sortVal);
		}

		// 按用户筛选
		if (sortType && sortType === 'user') {
			where['AI_QA_USER_ID'] = sortVal;
		}

		// 按评分筛选
		if (sortType && sortType === 'rating') {
			where['AI_QA_RATING'] = Number(sortVal);
		}

		// 按日期筛选
		if (sortType && sortType === 'date') {
			let date = new Date(sortVal);
			date.setHours(0, 0, 0, 0);
			let startTimestamp = Math.floor(date.getTime() / 1000);
			let endTimestamp = startTimestamp + 86400; // 加一天

			where['AI_QA_ADD_TIME'] = {
				$gte: startTimestamp,
				$lt: endTimestamp
			};
		}

		return await AiQaModel.getList(where, fields, orderBy, page, size, isTotal, oldTotal);
	}

	/**
	 * 获取问答详情（管理员）
	 */
	async getAdminQaDetail(id) {
		let qa = await AiQaModel.getOne({ _id: id });
		if (!qa) {
			this.AppError('问答记录不存在');
		}

		return qa;
	}

	/**
	 * 删除问答记录（管理员）
	 */
	async delQa(id) {
		let qa = await AiQaModel.getOne({ _id: id });
		if (!qa) {
			this.AppError('问答记录不存在');
		}

		// 物理删除
		await AiQaModel.del({ _id: id });

		return {
			message: '删除成功'
		};
	}

	/**
	 * 修改问答状态（管理员）
	 */
	async statusQa(id, status) {
		let qa = await AiQaModel.getOne({ _id: id });
		if (!qa) {
			this.AppError('问答记录不存在');
		}

		await AiQaModel.edit(id, {
			AI_QA_STATUS: status,
			AI_QA_EDIT_TIME: timeUtil.time()
		});

		let statusDesc = '';
		switch (status) {
			case AiQaModel.STATUS.COMM:
				statusDesc = '正常';
				break;
			case AiQaModel.STATUS.BLOCK:
				statusDesc = '已屏蔽';
				break;
			case AiQaModel.STATUS.DEL:
				statusDesc = '已删除';
				break;
			default:
				statusDesc = '未知状态';
		}

		return {
			statusDesc,
			message: '状态修改成功'
		};
	}

	/**
	 * 获取统计数据
	 */
	async getStatData() {
		// 总问答数
		let totalCount = await AiQaModel.count({});

		// 今日问答数
		let today = new Date();
		today.setHours(0, 0, 0, 0);
		let todayTimestamp = Math.floor(today.getTime() / 1000);

		let todayCount = await AiQaModel.count({
			AI_QA_ADD_TIME: {
				$gte: todayTimestamp
			}
		});

		// 本周问答数
		let weekAgo = new Date();
		weekAgo.setDate(weekAgo.getDate() - 7);
		weekAgo.setHours(0, 0, 0, 0);
		let weekTimestamp = Math.floor(weekAgo.getTime() / 1000);

		let weekCount = await AiQaModel.count({
			AI_QA_ADD_TIME: {
				$gte: weekTimestamp
			}
		});

		// 本月问答数
		let monthAgo = new Date();
		monthAgo.setDate(monthAgo.getDate() - 30);
		monthAgo.setHours(0, 0, 0, 0);
		let monthTimestamp = Math.floor(monthAgo.getTime() / 1000);

		let monthCount = await AiQaModel.count({
			AI_QA_ADD_TIME: {
				$gte: monthTimestamp
			}
		});

		// 活跃用户数（本月）
		let activeUsers = await AiQaModel.distinct('AI_QA_USER_ID', {
			AI_QA_ADD_TIME: {
				$gte: monthTimestamp
			}
		});

		// 平均评分
		let allQa = await AiQaModel.getAll({
			AI_QA_RATING: {
				$gt: 0
			}
		}, 'AI_QA_RATING');

		let avgRating = 0;
		if (allQa && allQa.length > 0) {
			let totalRating = allQa.reduce((sum, qa) => sum + qa.AI_QA_RATING, 0);
			avgRating = (totalRating / allQa.length).toFixed(2);
		}

		// 收藏数
		let favCount = await AiQaModel.count({
			AI_QA_IS_FAV: 1
		});

		return {
			totalCount,
			todayCount,
			weekCount,
			monthCount,
			activeUserCount: activeUsers ? activeUsers.length : 0,
			avgRating,
			favCount
		};
	}

	/**
	 * 获取热门问题TOP10
	 */
	async getHotQuestions() {
		// 按查看次数排序，取前10
		let hotQa = await AiQaModel.getAll(
			{ AI_QA_STATUS: AiQaModel.STATUS.COMM },
			'AI_QA_QUESTION,AI_QA_VIEW_CNT,AI_QA_ADD_TIME',
			{ AI_QA_VIEW_CNT: 'desc' },
			10
		);

		return hotQa || [];
	}

	/**
	 * 获取每日问答趋势（最近7天）
	 */
	async getDailyTrend() {
		let trend = [];
		let today = new Date();

		for (let i = 6; i >= 0; i--) {
			let date = new Date(today);
			date.setDate(date.getDate() - i);
			date.setHours(0, 0, 0, 0);
			let startTimestamp = Math.floor(date.getTime() / 1000);
			let endTimestamp = startTimestamp + 86400;

			let count = await AiQaModel.count({
				AI_QA_ADD_TIME: {
					$gte: startTimestamp,
					$lt: endTimestamp
				}
			});

			trend.push({
				date: date.toLocaleDateString('zh-CN'),
				count
			});
		}

		return trend;
	}
}

module.exports = AdminAiQaService;

