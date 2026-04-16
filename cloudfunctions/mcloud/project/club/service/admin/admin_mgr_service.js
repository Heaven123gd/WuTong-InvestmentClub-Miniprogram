/**
 * Notes: 管理员管理
 * Ver : CCMiniCloud Framework 2.0.1 ALL RIGHTS RESERVED BY cclinux0730 (wechat)
 * Date: 2021-07-11 07:48:00 
 */

const BaseProjectAdminService = require('./base_project_admin_service.js');
const util = require('../../../../framework/utils/util.js');
const dataUtil = require('../../../../framework/utils/data_util.js');
const timeUtil = require('../../../../framework/utils/time_util.js');
const AdminModel = require('../../../../framework/platform/model/admin_model.js');
const LogModel = require('../../../../framework/platform/model/log_model.js');
const md5Lib = require('../../../../framework/lib/md5_lib.js');

class AdminMgrService extends BaseProjectAdminService {

	//**管理员登录  */
	async adminLogin(name, password) {

		// 判断是否存在
		let where = {
			ADMIN_STATUS: 1,
			ADMIN_NAME: name,
			ADMIN_PASSWORD: md5Lib.md5(password)
		}
		let fields = 'ADMIN_ID,ADMIN_NAME,ADMIN_DESC,ADMIN_TYPE,ADMIN_LOGIN_TIME,ADMIN_LOGIN_CNT';
		let admin = await AdminModel.getOne(where, fields);
		if (!admin)
			this.AppError('管理员不存在或者已停用');

		let cnt = admin.ADMIN_LOGIN_CNT;

		// 生成token
		let token = dataUtil.genRandomString(32);
		let tokenTime = timeUtil.time();
		let data = {
			ADMIN_TOKEN: token,
			ADMIN_TOKEN_TIME: tokenTime,
			ADMIN_LOGIN_TIME: timeUtil.time(),
			ADMIN_LOGIN_CNT: cnt + 1
		}
		await AdminModel.edit(where, data);

		let type = admin.ADMIN_TYPE;
		let last = (!admin.ADMIN_LOGIN_TIME) ? '尚未登录' : timeUtil.timestamp2Time(admin.ADMIN_LOGIN_TIME);

		// 写日志
		this.insertLog('登录了系统', admin, LogModel.TYPE.SYS);

		return {
			token,
			name: admin.ADMIN_NAME,
			type,
			last,
			cnt
		}

	}

	async clearLog() {
		let where = {}
		await LogModel.del(where);
	}

	/** 取得日志分页列表 */
	async getLogList({
		search, // 搜索条件
		sortType, // 搜索菜单
		sortVal, // 搜索菜单
		orderBy, // 排序
		whereEx, //附加查询条件 
		page,
		size,
		oldTotal = 0
	}) {

		orderBy = orderBy || {
			LOG_ADD_TIME: 'desc'
		};
		let fields = '*';
		let where = {};

		if (util.isDefined(search) && search) {
			where.or = [{
				LOG_CONTENT: ['like', search]
			}, {
				LOG_ADMIN_DESC: ['like', search]
			}, {
				LOG_ADMIN_NAME: ['like', search]
			}];

		} else if (sortType && util.isDefined(sortVal)) {
			// 搜索菜单
			switch (sortType) {
				case 'type':
					// 按类型
					where.LOG_TYPE = Number(sortVal);
					break;
			}
		}
		let result = await LogModel.getList(where, fields, orderBy, page, size, true, oldTotal);


		return result;
	}

	/** 获取所有管理员 */
	async getMgrList({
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
		orderBy = {
			ADMIN_ADD_TIME: 'desc'
		}
		let fields = 'ADMIN_NAME,ADMIN_STATUS,ADMIN_PHONE,ADMIN_TYPE,ADMIN_LOGIN_CNT,ADMIN_LOGIN_TIME,ADMIN_DESC,ADMIN_EDIT_TIME,ADMIN_EDIT_IP';

		let where = {};
		where.and = {
			_pid: this.getProjectId() //复杂的查询在此处标注PID
		};
		if (util.isDefined(search) && search) {
			where.or = [{
				ADMIN_NAME: ['like', search]
			},
			{
				ADMIN_PHONE: ['like', search]
			},
			{
				ADMIN_DESC: ['like', search]
			}
			];
		} else if (sortType && util.isDefined(sortVal)) {
			// 搜索菜单
			switch (sortType) {
				case 'status':
					// 按类型
					where.and.ADMIN_STATUS = Number(sortVal);
					break;
				case 'type':
					// 按类型
					where.and.ADMIN_TYPE = Number(sortVal);
					break;
			}
		}

		return await AdminModel.getList(where, fields, orderBy, page, size, isTotal, oldTotal);
	}

	/** 删除管理员 */
	async delMgr(id, myAdminId) {
		// 检查是否删除自己
		let admin = await AdminModel.getOne({ _id: id });
		if (!admin) {
			this.AppError('管理员不存在');
		}

		// 不能删除自己
		if (id == myAdminId) {
			this.AppError('不能删除自己的账号');
		}

		// 不能删除超级管理员（如果当前管理员不是超级管理员）
		if (admin.ADMIN_TYPE == 1) {
			this.AppError('不能删除超级管理员');
		}

		// 删除管理员记录
		await AdminModel.del({ _id: id });

		// 写日志
		this.insertLog('删除了管理员「' + admin.ADMIN_NAME + '(' + admin.ADMIN_DESC + ')」', { _id: myAdminId, ADMIN_NAME: 'admin', ADMIN_DESC: '管理员' }, LogModel.TYPE.SYS);
	}

	/** 添加新的管理员 */
	async insertMgr({
		name,
		desc,
		phone,
		password
	}) {
		// 检查账号是否重复
		let whereName = {
			ADMIN_NAME: name
		}
		let cnt = await AdminModel.count(whereName);
		if (cnt > 0) {
			this.AppError('该账号已存在');
		}

		// 检查手机号是否重复（如果提供了手机号）
		if (phone) {
			let wherePhone = {
				ADMIN_PHONE: phone
			}
			let phoneCnt = await AdminModel.count(wherePhone);
			if (phoneCnt > 0) {
				this.AppError('该手机号已被使用');
			}
		}

		// 创建管理员数据
		let data = {
			ADMIN_NAME: name,
			ADMIN_DESC: desc,
			ADMIN_PHONE: phone || '',
			ADMIN_PASSWORD: md5Lib.md5(password),
			ADMIN_STATUS: 1,
			ADMIN_TYPE: 0, // 默认为普通管理员
			ADMIN_LOGIN_CNT: 0,
			ADMIN_LOGIN_TIME: 0
		}

		// 插入管理员记录
		let id = await AdminModel.insert(data);

		// 写日志
		this.insertLog('添加了管理员「' + name + '(' + desc + ')」', { _id: id, ADMIN_NAME: name, ADMIN_DESC: desc }, LogModel.TYPE.SYS);

		return { id };
	}

	/** 修改状态 */
	async statusMgr(id, status, myAdminPhone) {
		// 检查管理员是否存在
		let admin = await AdminModel.getOne({ _id: id });
		if (!admin) {
			this.AppError('管理员不存在');
		}

		// 不能修改自己的状态
		if (admin.ADMIN_PHONE == myAdminPhone) {
			this.AppError('不能修改自己的状态');
		}

		// 不能修改超级管理员的状态
		if (admin.ADMIN_TYPE == 1) {
			this.AppError('不能修改超级管理员的状态');
		}

		// 更新状态
		let data = {
			ADMIN_STATUS: status
		}
		await AdminModel.edit({ _id: id }, data);

		// 写日志
		let statusDesc = status == 1 ? '启用' : '禁用';
		this.insertLog(statusDesc + '了管理员「' + admin.ADMIN_NAME + '(' + admin.ADMIN_DESC + ')」', admin, LogModel.TYPE.SYS);
	}
 

	/** 获取管理员信息 */
	async getMgrDetail(id) {
		let fields = '*';

		let where = {
			_id: id
		}
		let mgr = await AdminModel.getOne(where, fields);
		if (!mgr) return null;

		return mgr;
	}

	/** 修改管理员 */
	async editMgr(id, {
		name,
		desc,
		phone,
		password
	}) {
		// 检查管理员是否存在
		let admin = await AdminModel.getOne({ _id: id });
		if (!admin) {
			this.AppError('管理员不存在');
		}

		// 检查账号是否与其他管理员重复
		let whereName = {
			ADMIN_NAME: name,
			_id: ['<>', id]
		}
		let cnt = await AdminModel.count(whereName);
		if (cnt > 0) {
			this.AppError('该账号已被其他管理员使用');
		}

		// 检查手机号是否与其他管理员重复（如果提供了手机号）
		if (phone) {
			let wherePhone = {
				ADMIN_PHONE: phone,
				_id: ['<>', id]
			}
			let phoneCnt = await AdminModel.count(wherePhone);
			if (phoneCnt > 0) {
				this.AppError('该手机号已被其他管理员使用');
			}
		}

		// 更新管理员数据
		let data = {
			ADMIN_NAME: name,
			ADMIN_DESC: desc,
			ADMIN_PHONE: phone || ''
		}

		// 如果提供了新密码，则更新密码
		if (password && password.length > 0) {
			data.ADMIN_PASSWORD = md5Lib.md5(password);
		}

		// 更新管理员记录
		await AdminModel.edit({ _id: id }, data);

		// 写日志
		this.insertLog('修改了管理员「' + name + '(' + desc + ')」', admin, LogModel.TYPE.SYS);
	}

	/** 修改自身密码 */
	async pwdtMgr(adminId, oldPassword, password) {
		// 检查管理员是否存在
		let admin = await AdminModel.getOne({ _id: adminId });
		if (!admin) {
			this.AppError('管理员不存在');
		}

		// 验证旧密码是否正确
		if (admin.ADMIN_PASSWORD != md5Lib.md5(oldPassword)) {
			this.AppError('旧密码不正确');
		}

		// 更新密码
		let data = {
			ADMIN_PASSWORD: md5Lib.md5(password)
		}
		await AdminModel.edit({ _id: adminId }, data);

		// 写日志
		this.insertLog('修改了自己的密码', admin, LogModel.TYPE.SYS);
	}
}

module.exports = AdminMgrService;