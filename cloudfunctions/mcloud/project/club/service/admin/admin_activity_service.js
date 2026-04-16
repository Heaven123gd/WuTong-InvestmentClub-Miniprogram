/**
 * Notes: 活动后台管理
 * Ver : CCMiniCloud Framework 2.0.1 ALL RIGHTS RESERVED BY cclinux0730 (wechat)
 * Date: 2025-06-23 07:48:00 
 */

const BaseProjectAdminService = require('./base_project_admin_service.js');
const ActivityService = require('../activity_service.js');
const util = require('../../../../framework/utils/util.js');
const cloudUtil = require('../../../../framework/cloud/cloud_util.js');
const cloudBase = require('../../../../framework/cloud/cloud_base.js');
const timeUtil = require('../../../../framework/utils/time_util.js');
const dataUtil = require('../../../../framework/utils/data_util.js');
const ActivityModel = require('../../model/activity_model.js');
const ActivityJoinModel = require('../../model/activity_join_model.js');
const UserModel = require('../../model/user_model.js');
const exportUtil = require('../../../../framework/utils/export_util.js');
const projectSetting = require('../../public/project_config.js');
const PointsHistoryModel = require('../../model/points_history_model.js');


// 导出报名数据KEY
const EXPORT_ACTIVITY_JOIN_DATA_KEY = 'EXPORT_ACTIVITY_JOIN_DATA';

class AdminActivityService extends BaseProjectAdminService {

	/**取得我发起的活动分页列表 */
	async getMyActivityList(userId, {
		search, // 搜索条件
		sortType, // 搜索菜单
		sortVal, // 搜索菜单
		orderBy, // 排序
		whereEx, //附加查询条件
		page,
		size,
		isTotal = true,
		oldTotal
	}) {

		orderBy = orderBy || {
			'ACTIVITY_ADD_TIME': 'desc'
		};
		let fields = 'ACTIVITY_METHOD,ACTIVITY_JOIN_CNT,ACTIVITY_TITLE,ACTIVITY_CATE_ID,ACTIVITY_CATE_NAME,ACTIVITY_EDIT_TIME,ACTIVITY_ADD_TIME,ACTIVITY_ORDER,ACTIVITY_STATUS,ACTIVITY_VOUCH,ACTIVITY_MAX_CNT,ACTIVITY_START,ACTIVITY_END,ACTIVITY_STOP,ACTIVITY_CANCEL_SET,ACTIVITY_CHECK_SET,ACTIVITY_QR,ACTIVITY_OBJ';

		let where = {};
		where.and = {
			ACTIVITY_USER_ID: userId,
			_pid: this.getProjectId() //复杂的查询在此处标注PID
		};

		if (util.isDefined(search) && search) {
			where.or = [{
				ACTIVITY_TITLE: ['like', search]
			},];

		} else if (sortType && util.isDefined(sortVal)) {
			// 搜索菜单
			switch (sortType) {
				case 'cateId': {
					where.and.ACTIVITY_CATE_ID = String(sortVal);
					break;
				}
				case 'status': {
					where.and.ACTIVITY_STATUS = Number(sortVal);
					break;
				}
				case 'vouch': {
					where.and.ACTIVITY_VOUCH = 1;
					break;
				}
				case 'top': {
					where.and.ACTIVITY_ORDER = 0;
					break;
				}
				case 'sort': {
					orderBy = this.fmtOrderBySort(sortVal, 'ACTIVITY_ADD_TIME');
					break;
				}
			}
		}

		return await ActivityModel.getList(where, fields, orderBy, page, size, isTotal, oldTotal);
	}

	/**删除数据 */
	async delActivity(id, userId = '', isAdmin = false) {
		console.log('delActivity - id:', id, 'userId:', userId, 'isAdmin:', isAdmin);

		// 查询活动是否存在
		let where = {
			_id: id
		};

		// 如果不是管理员，需要验证是否是自己发起的活动
		if (!isAdmin && userId) {
			where.ACTIVITY_USER_ID = userId;
		}

		let activity = await ActivityModel.getOne(where);
		if (!activity) {
			this.AppError('活动不存在或无权限删除');
		}

		// 删除活动
		await ActivityModel.del(where);

		// 删除该活动的所有报名记录
		await ActivityJoinModel.del({ ACTIVITY_JOIN_ACTIVITY_ID: id });
	}

	/**添加 */
	async insertActivity(userId, isAdmin, {
		title,
		cateId,
		cateName,

		maxCnt,
		start,
		end,
		stop,

		method,
		address,
		addressGeo,

		cancelSet,
		checkSet,
		isMenu,

		order,
		forms,
		joinForms,
	}) {

		console.log('insertActivity - userId:', userId, 'isAdmin:', isAdmin);

		// 时间转换
		start = timeUtil.time2Timestamp(start);
		end = timeUtil.time2Timestamp(end);
		stop = timeUtil.time2Timestamp(stop);

		// 数据验证
		if (end < start) {
			this.AppError('活动结束时间不能早于开始时间');
		}

		if (stop > end) {
			this.AppError('报名截止时间不能晚于活动结束时间');
		}

		// 提取城市信息
		let city = '';
		for (let k = 0; k < forms.length; k++) {
			if (forms[k].mark == 'city') {
				city = forms[k].val ? forms[k].val[1] : '';
				break;
			}
		}

		// 组装数据
		let data = {
			ACTIVITY_TITLE: title,
			ACTIVITY_CATE_ID: cateId,
			ACTIVITY_CATE_NAME: cateName,
			ACTIVITY_ORDER: order,

			ACTIVITY_MAX_CNT: maxCnt,
			ACTIVITY_START: start,
			ACTIVITY_END: end,
			ACTIVITY_STOP: stop,
			ACTIVITY_START_DAY: timeUtil.timestamp2Time(start, 'Y-M-D'),
			ACTIVITY_END_DAY: timeUtil.timestamp2Time(end, 'Y-M-D'),

			ACTIVITY_METHOD: method,
			ACTIVITY_ADDRESS: address,
			ACTIVITY_ADDRESS_GEO: addressGeo,

			ACTIVITY_CANCEL_SET: cancelSet,
			ACTIVITY_CHECK_SET: checkSet,
			ACTIVITY_IS_MENU: isMenu,

			ACTIVITY_FORMS: forms,
			ACTIVITY_OBJ: dataUtil.dbForms2Obj(forms),
			ACTIVITY_JOIN_FORMS: joinForms,

			ACTIVITY_TYPE: isAdmin ? 0 : 1, // 0=后台发起,1=用户发起
			ACTIVITY_USER_ID: isAdmin ? '' : userId,
			ACTIVITY_STATUS: ActivityModel.STATUS.WAIT, // 所有新发布的活动都设为待审核状态
		};

		console.log('insertActivity - ACTIVITY_TYPE:', data.ACTIVITY_TYPE, 'ACTIVITY_USER_ID:', data.ACTIVITY_USER_ID);

		// 如果有城市信息，添加到OBJ中
		if (city) {
			data.ACTIVITY_OBJ.city = city;
		}

		// 插入数据库
		let id = await ActivityModel.insert(data);

		console.log('insertActivity - 活动已创建，ID:', id);

		// 生成活动二维码
		try {
			let qr = await this.genDetailQr('activity', id);
			if (qr) {
				await ActivityModel.edit(id, { ACTIVITY_QR: qr });
			}
		} catch (err) {
			console.error('生成二维码失败:', err);
			// 二维码生成失败不影响活动创建
		}

		return { id };
	}


	/**更新数据 */
	async editActivity(userId, isAdmin, {
		id,
		title,
		cateId, // 二级分类
		cateName,

		maxCnt,
		start,
		end,
		stop,

		method,
		address,
		addressGeo,

		cancelSet,
		checkSet,
		isMenu,

		order,
		forms,
		joinForms
	}) {

		console.log('editActivity - userId:', userId, 'isAdmin:', isAdmin, 'id:', id);

		// 查询活动是否存在
		let where = {
			_id: id
		};

		// 如果不是管理员，需要验证是否是自己发起的活动
		if (!isAdmin) {
			where.ACTIVITY_USER_ID = userId;
		}

		let activity = await ActivityModel.getOne(where);
		if (!activity) {
			this.AppError('活动不存在或无权限编辑');
		}

		// 时间转换
		start = timeUtil.time2Timestamp(start);
		end = timeUtil.time2Timestamp(end);
		stop = timeUtil.time2Timestamp(stop);

		// 数据验证
		if (end < start) {
			this.AppError('活动结束时间不能早于开始时间');
		}

		if (stop > end) {
			this.AppError('报名截止时间不能晚于活动结束时间');
		}

		// 提取城市信息
		let city = '';
		for (let k = 0; k < forms.length; k++) {
			if (forms[k].mark == 'city') {
				city = forms[k].val ? forms[k].val[1] : '';
				break;
			}
		}

		// 组装更新数据
		let data = {
			ACTIVITY_TITLE: title,
			ACTIVITY_CATE_ID: cateId,
			ACTIVITY_CATE_NAME: cateName,
			ACTIVITY_ORDER: order,

			ACTIVITY_MAX_CNT: maxCnt,
			ACTIVITY_START: start,
			ACTIVITY_END: end,
			ACTIVITY_STOP: stop,
			ACTIVITY_START_DAY: timeUtil.timestamp2Time(start, 'Y-M-D'),
			ACTIVITY_END_DAY: timeUtil.timestamp2Time(end, 'Y-M-D'),

			ACTIVITY_METHOD: method,
			ACTIVITY_ADDRESS: address,
			ACTIVITY_ADDRESS_GEO: addressGeo,

			ACTIVITY_CANCEL_SET: cancelSet,
			ACTIVITY_CHECK_SET: checkSet,
			ACTIVITY_IS_MENU: isMenu,

			ACTIVITY_FORMS: forms,
			ACTIVITY_OBJ: dataUtil.dbForms2Obj(forms),
			ACTIVITY_JOIN_FORMS: joinForms,

			ACTIVITY_STATUS: ActivityModel.STATUS.WAIT, // 编辑后重置为待审核状态
		};

		// 如果有城市信息，添加到OBJ中
		if (city) {
			data.ACTIVITY_OBJ.city = city;
		}

		// 更新数据库
		await ActivityModel.edit(id, data);

		return { id };
	}

	/**修改状态 */
	async statusActivity(id, status, userId = '', isAdmin = false) {
		console.log('statusActivity - id:', id, 'status:', status, 'userId:', userId, 'isAdmin:', isAdmin);

		// 查询活动是否存在
		let where = {
			_id: id
		};

		// 如果不是管理员，需要验证是否是自己发起的活动
		if (!isAdmin && userId) {
			where.ACTIVITY_USER_ID = userId;
		}

		let activity = await ActivityModel.getOne(where);
		if (!activity) {
			this.AppError('活动不存在或无权限操作');
		}

		// 更新状态
		await ActivityModel.edit(id, { ACTIVITY_STATUS: status });

		// 返回状态描述
		let statusDesc = '';
		switch (status) {
			case ActivityModel.STATUS.COMM:
				statusDesc = '正常';
				break;
			case ActivityModel.STATUS.UNUSE:
				statusDesc = '已停止';
				break;
			case ActivityModel.STATUS.UNCHECK:
				statusDesc = '审核未过';
				break;
			case ActivityModel.STATUS.WAIT:
				statusDesc = '待审核';
				break;
			default:
				statusDesc = '未知状态';
		}

		return { statusDesc };
	}

	async genDetailQr(type, id) {

		let cloud = cloudBase.getCloud();

		let page = `projects/${this.getProjectId()}/pages/${type}/detail/${type}_detail`;
		console.log('page=', page);
		let result = await cloud.openapi.wxacode.getUnlimited({
			scene: id,
			width: 280,
			check_path: false,
			//env_version: 'trial', //release,trial,develop
			page
		});

		let cloudPath = `${this.getProjectId()}/${type}/${id}/qr.png`;
		console.log('cloudPath=', cloudPath);
		let upload = await cloud.uploadFile({
			cloudPath,
			fileContent: result.buffer,
		});

		if (!upload || !upload.fileID) return;

		return upload.fileID;
	}

	// 更新forms信息
	async updateActivityForms({
		id,
		hasImageForms
	}) {
		// 查询活动是否存在
		let where = {
			_id: id
		};
		let activity = await ActivityModel.getOne(where, 'ACTIVITY_FORMS');
		if (!activity) {
			this.AppError('活动不存在');
		}

		// 合并图片表单数据
		let forms = activity.ACTIVITY_FORMS;
		let newForms = [];

		// 保留非图片字段
		for (let k = 0; k < forms.length; k++) {
			let isImageField = false;
			for (let j = 0; j < hasImageForms.length; j++) {
				if (forms[k].mark == hasImageForms[j].mark) {
					isImageField = true;
					break;
				}
			}
			if (!isImageField) {
				newForms.push(forms[k]);
			}
		}

		// 添加新的图片字段
		newForms = newForms.concat(hasImageForms);

		// 更新数据
		let data = {
			ACTIVITY_FORMS: newForms,
			ACTIVITY_OBJ: dataUtil.dbForms2Obj(newForms)
		};

		await ActivityModel.edit(id, data);
	}

	/**获取信息 */
	async getActivityDetail(id) {
		let fields = '*';

		let where = {
			_id: id
		}

		let activity = await ActivityModel.getOne(where, fields);
		if (!activity) return null;

		return activity;
	}

	/**取得分页列表 */
	async getAdminActivityList({
		search, // 搜索条件
		sortType, // 搜索菜单
		sortVal, // 搜索菜单
		orderBy, // 排序
		whereEx, //附加查询条件
		page,
		size,
		isTotal = true,
		oldTotal
	}) {

		orderBy = orderBy || {
			'ACTIVITY_ORDER': 'asc',
			'ACTIVITY_ADD_TIME': 'desc'
		};
		let fields = 'ACTIVITY_USER_ID,ACTIVITY_TYPE,ACTIVITY_METHOD,ACTIVITY_JOIN_CNT,ACTIVITY_TITLE,ACTIVITY_CATE_ID,ACTIVITY_CATE_NAME,ACTIVITY_EDIT_TIME,ACTIVITY_ADD_TIME,ACTIVITY_ORDER,ACTIVITY_STATUS,ACTIVITY_VOUCH,ACTIVITY_MAX_CNT,ACTIVITY_START,ACTIVITY_END,ACTIVITY_STOP,ACTIVITY_CANCEL_SET,ACTIVITY_CHECK_SET,ACTIVITY_QR,ACTIVITY_OBJ,user.USER_NAME';

		let where = {};
		where.and = {
			_pid: this.getProjectId() //复杂的查询在此处标注PID
		};

		if (util.isDefined(search) && search) {
			where.or = [{
				ACTIVITY_TITLE: ['like', search]
			},];

		} else if (sortType && util.isDefined(sortVal)) {
			// 搜索菜单
			switch (sortType) {
				case 'cateId': {
					where.and.ACTIVITY_CATE_ID = String(sortVal);
					break;
				}
				case 'method': {
					where.and.ACTIVITY_METHOD = Number(sortVal);
					break;
				}
				case 'status': {
					where.and.ACTIVITY_STATUS = Number(sortVal);
					break;
				}
				case 'vouch': {
					where.and.ACTIVITY_VOUCH = 1;
					break;
				}
				case 'top': {
					where.and.ACTIVITY_ORDER = 0;
					break;
				}
				case 'sort': {
					orderBy = this.fmtOrderBySort(sortVal, 'ACTIVITY_ADD_TIME');
					break;
				}
			}
		}

		let joinParams = {
			from: UserModel.CL,
			localField: 'ACTIVITY_USER_ID',
			foreignField: 'USER_MINI_OPENID',
			as: 'user',
		};

		return await ActivityModel.getListJoin(joinParams, where, fields, orderBy, page, size, isTotal, oldTotal);
	}

	/**置顶与排序设定 */
	async sortActivity(id, sort) {
		this.AppError('[俱乐部]该功能暂不开放，如有需要请加作者微信：cclinux0730');
	}


	/**首页设定 */
	async vouchActivity(id, vouch) {
		this.AppError('[俱乐部]该功能暂不开放，如有需要请加作者微信：cclinux0730');

	}

	//#############################   
	/** 清空 */
	async clearActivityJoinAll(activityId) {
		this.AppError('[俱乐部]该功能暂不开放，如有需要请加作者微信：cclinux0730');
	}


	//#############################
	/**报名分页列表 */
	async getActivityJoinList({
		search, // 搜索条件
		sortType, // 搜索菜单
		sortVal, // 搜索菜单
		orderBy, // 排序
		activityId,
		page,
		size,
		isTotal = true,
		oldTotal
	}) {

		orderBy = orderBy || {
			'ACTIVITY_JOIN_ADD_TIME': 'desc'
		};
		let fields = '*';

		let where = {
			ACTIVITY_JOIN_ACTIVITY_ID: activityId
		};
		if (util.isDefined(search) && search) {
			where['ACTIVITY_JOIN_FORMS.val'] = {
				$regex: '.*' + search,
				$options: 'i'
			};
		} else if (sortType && util.isDefined(sortVal)) {
			// 搜索菜单
			switch (sortType) {
				case 'status':
					// 按类型  
					where.ACTIVITY_JOIN_STATUS = Number(sortVal);
					break;
				case 'checkin':
					// 签到
					where.ACTIVITY_JOIN_STATUS = ActivityJoinModel.STATUS.SUCC;
					if (sortVal == 1) {
						where.ACTIVITY_JOIN_IS_CHECKIN = 1;
					} else {
						where.ACTIVITY_JOIN_IS_CHECKIN = 0;
					}
					break;
			}
		}

		return await ActivityJoinModel.getList(where, fields, orderBy, page, size, isTotal, oldTotal);
	}

	/**修改报名状态
	 */
	async statusActivityJoin(activityJoinId, status, reason = '') {
		console.log('statusActivityJoin - activityJoinId:', activityJoinId, 'status:', status, 'reason:', reason);

		// 查询报名记录 - 使用 _id 而不是 ACTIVITY_JOIN_ID
		let where = {
			_id: activityJoinId,
			_pid: this.getProjectId()
		};

		let activityJoin = await ActivityJoinModel.getOne(where);
		if (!activityJoin) {
			this.AppError('报名记录不存在');
		}

		// 更新报名状态
		let updateData = {
			ACTIVITY_JOIN_STATUS: status,
			ACTIVITY_JOIN_EDIT_TIME: timeUtil.time()
		};

		// 如果有审核理由，保存理由
		if (reason) {
			updateData.ACTIVITY_JOIN_REASON = reason;
		}

		// 如果状态改为审核不通过或取消，清除签到状态
		if (status == ActivityJoinModel.STATUS.ADMIN_CANCEL) {
			updateData.ACTIVITY_JOIN_IS_CHECKIN = 0;
		}

		await ActivityJoinModel.edit(where, updateData);

		return {
			success: true,
			message: '操作成功'
		};
	}


	/** 取消某项目的所有报名记录 */
	async cancelActivityJoinAll(activityId, reason) {
		console.log('cancelActivityJoinAll - activityId:', activityId, 'reason:', reason);

		// 查询该活动的所有报名记录
		let where = {
			ACTIVITY_JOIN_ACTIVITY_ID: activityId,
			_pid: this.getProjectId()
		};

		// 更新所有报名记录的状态为审核不通过
		let updateData = {
			ACTIVITY_JOIN_STATUS: ActivityJoinModel.STATUS.ADMIN_CANCEL,
			ACTIVITY_JOIN_REASON: reason || '管理员批量取消',
			ACTIVITY_JOIN_IS_CHECKIN: 0,
			ACTIVITY_JOIN_EDIT_TIME: timeUtil.time()
		};

		let result = await ActivityJoinModel.editMany(where, updateData);

		return {
			success: true,
			message: '批量取消成功',
			count: result.modifiedCount || 0
		};
	}

	/** 删除报名 */
	async delActivityJoin(activityJoinId) {
		console.log('delActivityJoin - activityJoinId:', activityJoinId);

		// 查询报名记录 - 使用 _id 而不是 ACTIVITY_JOIN_ID
		let where = {
			_id: activityJoinId,
			_pid: this.getProjectId()
		};

		let activityJoin = await ActivityJoinModel.getOne(where);
		if (!activityJoin) {
			this.AppError('报名记录不存在');
		}

		// 删除报名记录
		await ActivityJoinModel.del(where);

		// 更新活动的报名人数统计
		let activity = await ActivityModel.getOne({ _id: activityJoin.ACTIVITY_JOIN_ACTIVITY_ID });
		if (activity && activity.ACTIVITY_JOIN_CNT > 0) {
			await ActivityModel.edit(activityJoin.ACTIVITY_JOIN_ACTIVITY_ID, {
				ACTIVITY_JOIN_CNT: activity.ACTIVITY_JOIN_CNT - 1
			});
		}

		return {
			success: true,
			message: '删除成功'
		};
	}

	/** 自助签到码 */
	async genActivitySelfCheckinQr(page, activityId) {
		if (!page || !activityId) this.AppError('参数错误');

		let cloud = cloudBase.getCloud();

		if (page.startsWith('/')) page = page.substring(1);
		let scene = String(activityId);

		let result = await cloud.openapi.wxacode.getUnlimited({
			scene,
			width: 280,
			check_path: false,
			//env_version: 'trial', //release,trial,develop
			page
		});

		let cloudPath = `${this.getProjectId()}/activity/${activityId}/self_checkin_qr.png`;
		let upload = await cloud.uploadFile({
			cloudPath,
			fileContent: result.buffer,
		});

		if (!upload || !upload.fileID) return '';

		let ret = await cloudUtil.getTempFileURLOne(upload.fileID);
		return ret + '?rd=' + this._timestamp;
	}

	/** 管理员按钮核销 */
	async checkinActivityJoin(activityJoinId, flag) {
		console.log('checkinActivityJoin - activityJoinId:', activityJoinId, 'flag:', flag);

		// 查询报名记录 - 使用 _id 而不是 ACTIVITY_JOIN_ID
		let where = {
			_id: activityJoinId,
			_pid: this.getProjectId()
		};

		let activityJoin = await ActivityJoinModel.getOne(where);
		if (!activityJoin) {
			this.AppError('报名记录不存在');
		}

		// 检查是否已签到（如果 flag=0 表示取消签到，不需要检查）
		if (flag == 1 && activityJoin.ACTIVITY_JOIN_IS_CHECKIN == 1) {
			this.AppError('该用户已签到，请勿重复签到');
		}

		// 获取活动信息
		let activity = await ActivityModel.getOne({ _id: activityJoin.ACTIVITY_JOIN_ACTIVITY_ID });
		if (!activity) {
			this.AppError('活动不存在');
		}

		// 更新签到状态
		let updateData = {
			ACTIVITY_JOIN_IS_CHECKIN: flag,
			ACTIVITY_JOIN_EDIT_TIME: timeUtil.time()
		};

		// 如果是签到操作，记录签到时间
		if (flag == 1) {
			updateData.ACTIVITY_JOIN_CHECKIN_TIME = timeUtil.time();
		}

		await ActivityJoinModel.edit(where, updateData);

		// 只有签到操作才增加积分（取消签到不扣除积分）
		if (flag == 1) {
			// 增加用户积分（如果启用了积分系统）
			let projectConfig = require('../../public/project_config.js');
			if (projectConfig.POINTS_CONFIG && projectConfig.POINTS_CONFIG.ENABLED) {
				try {
					let PointsService = require('../../service/points_service.js');
					let pointsService = new PointsService();
					let points = projectConfig.POINTS_CONFIG.CHECKIN_POINTS || 10;

					await pointsService.addUserPoints(
						activityJoin.ACTIVITY_JOIN_USER_ID,
						points,
						activityJoin.ACTIVITY_JOIN_ACTIVITY_ID,
						activityJoinId,
						`签到活动：${activity.ACTIVITY_TITLE}`,
						0 // type: 0=签到获得
					);

					console.log('checkinActivityJoin - 积分已增加，用户:', activityJoin.ACTIVITY_JOIN_USER_ID, '积分:', points);
				} catch (e) {
					console.error('checkinActivityJoin - 积分增加失败:', e);
					// 不影响签到流程，只记录错误
				}
			}
		} else if (flag == 0 && activityJoin.ACTIVITY_JOIN_IS_CHECKIN == 1) {
			// 取消签到后扣除积分（如果启用了积分系统）
			if (projectSetting.POINTS_CONFIG && projectSetting.POINTS_CONFIG.ENABLED) {
				try {
					let history = await PointsHistoryModel.getOne({
						_pid: this.getProjectId(),
						POINTS_HISTORY_ACTIVITY_JOIN_ID: activityJoinId,
						POINTS_HISTORY_TYPE: 0
					});
					if (history && history.POINTS_HISTORY_POINTS > 0) {
						let PointsService = require('../../service/points_service.js');
						let pointsService = new PointsService();
						await pointsService.deductUserPoints(
							activityJoin.ACTIVITY_JOIN_USER_ID,
							history.POINTS_HISTORY_POINTS,
							`取消签到活动：${activity.ACTIVITY_TITLE}`
						);
					}
				} catch (e) {
					console.error('checkinActivityJoin - 积分扣除失败:', e);
					// 不影响取消签到流程
				}
			}
		}

		return {
			success: true,
			message: flag == 1 ? '签到成功' : '取消签到成功'
		};
	}

	/** 管理员扫码核销 */
	async scanActivityJoin(activityId, code) {
		console.log('scanActivityJoin - activityId:', activityId, 'code:', code);

		// 查询报名记录
		let where = {
			ACTIVITY_JOIN_ACTIVITY_ID: activityId,
			ACTIVITY_JOIN_CODE: code,
			_pid: this.getProjectId()
		};

		let activityJoin = await ActivityJoinModel.getOne(where);
		if (!activityJoin) {
			this.AppError('报名记录不存在或二维码错误');
		}

		// 检查是否已签到
		if (activityJoin.ACTIVITY_JOIN_IS_CHECKIN == 1) {
			this.AppError('该用户已签到，请勿重复签到');
		}

		// 获取活动信息
		let activity = await ActivityModel.getOne({ _id: activityId });
		if (!activity) {
			this.AppError('活动不存在');
		}

		// 更新签到状态
		let updateData = {
			ACTIVITY_JOIN_IS_CHECKIN: 1,
			ACTIVITY_JOIN_CHECKIN_TIME: timeUtil.time(),
			ACTIVITY_JOIN_EDIT_TIME: timeUtil.time()
		};

		await ActivityJoinModel.edit(where, updateData);

		// 增加用户积分（如果启用了积分系统）
		let projectConfig = require('../../public/project_config.js');
		if (projectConfig.POINTS_CONFIG && projectConfig.POINTS_CONFIG.ENABLED) {
			try {
				let PointsService = require('../../service/points_service.js');
				let pointsService = new PointsService();
				let points = projectConfig.POINTS_CONFIG.CHECKIN_POINTS || 10;

				await pointsService.addUserPoints(
					activityJoin.ACTIVITY_JOIN_USER_ID,
					points,
					activityId,
					activityJoin.ACTIVITY_JOIN_ID,
					`签到活动：${activity.ACTIVITY_TITLE}`,
					0 // type: 0=签到获得
				);

				console.log('scanActivityJoin - 积分已增加，用户:', activityJoin.ACTIVITY_JOIN_USER_ID, '积分:', points);
			} catch (e) {
				console.error('scanActivityJoin - 积分增加失败:', e);
				// 不影响签到流程，只记录错误
			}
		}

		return {
			success: true,
			message: '签到成功',
			userName: activityJoin.ACTIVITY_JOIN_OBJ?.USER_NAME || '用户'
		};
	}

	// #####################导出报名数据
	/**获取报名数据 */
	async getActivityJoinDataURL() {
		return await exportUtil.getExportDataURL(EXPORT_ACTIVITY_JOIN_DATA_KEY);
	}

	/**删除报名数据 */
	async deleteActivityJoinDataExcel() {
		return await exportUtil.deleteDataExcel(EXPORT_ACTIVITY_JOIN_DATA_KEY);
	}

	/**导出报名数据 */
	async exportActivityJoinDataExcel({
		activityId,
		status
	}) {
		// 获取活动信息
		let activity = await ActivityModel.getOne(activityId);
		if (!activity) {
			this.AppError('活动不存在');
		}

		// 构建查询条件
		let where = {
			ACTIVITY_JOIN_ACTIVITY_ID: activityId
		};

		// 如果指定了状态，添加状态过滤（999表示所有状态）
		if (util.isDefined(status) && Number(status) !== 999) {
			where.ACTIVITY_JOIN_STATUS = Number(status);
		}

		// 计算总数
		let total = await ActivityJoinModel.count(where);
		console.log('[ExportActivityJoin] TOTAL=' + total);

		// 定义存储数据
		let data = [];

		// 获取活动的报名表单字段配置（始终使用最新配置）
		let joinFields = projectSetting.ACTIVITY_JOIN_FIELDS || [];

		// 定义Excel列
		const options = {
			'!cols': [
				{ column: '序号', wch: 10 },
				{ column: '报名时间', wch: 30 },
				{ column: '状态', wch: 15 },
				{ column: '是否签到', wch: 15 },
				{ column: '签到时间', wch: 30 },
				...dataUtil.getTitleByForm(joinFields)
			]
		};

		// 标题栏
		let ROW_TITLE = options['!cols'].map((item) => (item.column));
		data.push(ROW_TITLE);

		// 按每次100条导出数据
		let size = 100;
		let page = Math.ceil(total / size);
		let orderBy = {
			'ACTIVITY_JOIN_ADD_TIME': 'desc'
		}

		let order = 0;
		for (let i = 1; i <= page; i++) {
			let list = await ActivityJoinModel.getList(where, '*', orderBy, i, size, false);
			console.log('[ExportActivityJoin] Now export cnt=' + list.list.length);

			for (let k = 0; k < list.list.length; k++) {
				let node = list.list[k];

				order++;

				// 数据节点
				let arr = [];
				arr.push(order);

				// 报名时间
				arr.push(timeUtil.timestamp2Time(node.ACTIVITY_JOIN_ADD_TIME, 'Y-M-D h:m:s'));

				// 状态
				arr.push(ActivityJoinModel.getDesc('STATUS', node.ACTIVITY_JOIN_STATUS));

				// 是否签到
				arr.push(node.ACTIVITY_JOIN_IS_CHECKIN == 1 ? '已签到' : '未签到');

				// 签到时间
				arr.push(node.ACTIVITY_JOIN_CHECKIN_TIME ? timeUtil.timestamp2Time(node.ACTIVITY_JOIN_CHECKIN_TIME, 'Y-M-D h:m:s') : '');

				// 报名表单字段
				for (let k = 0; k < joinFields.length; k++) {
					arr.push(dataUtil.getValByForm(node.ACTIVITY_JOIN_FORMS, joinFields[k].mark, joinFields[k].title));
				}

				data.push(arr)
			}

		}

		return await exportUtil.exportDataExcel(EXPORT_ACTIVITY_JOIN_DATA_KEY, '活动报名数据', total, data, options);

	}
}

module.exports = AdminActivityService;
