module.exports = {
	// ## 缓存相关
	CACHE_CALENDAR_TIME: 60 * 30, //日历缓存


	// ### 会员购买相关
	MEMBER_RULES: [
		{ money: 120 * 100, day: 365, label: '普通会员', type: 2 },
		{ money: 80 * 100, day: 365, label: '学生会员', type: 1 },

	],

	// ### 积分相关
	POINTS_CONFIG: {
		CHECKIN_POINTS: 10, // 签到一次获得的积分
		ENABLED: true, // 是否启用积分系统
	},

	// ### 活动报名字段配置
	ACTIVITY_JOIN_FIELDS: [
		{ mark: 'name', type: 'text', title: '姓名', must: true, max: 30 },
		{ mark: 'phone', type: 'mobile', title: '手机', must: true, edit: false, ext: { hidden: true } },
		{ mark: 'company', title: '公司', type: 'text', must: true, max: 50, desc: '请填写您所在的公司名称' },
		{ mark: 'position', title: '职位', type: 'text', must: true, max: 30, desc: '请填写您的职位/岗位' },
		{ mark: 'wechat_id', title: '微信号', type: 'text', must: true, max: 50, desc: '请填写微信号，加入嘉宾交流群' },
		{ mark: 'is_gsxy_student', title: '是否为管院学生', type: 'radio', must: true, selectOptions: ['是', '否'] },
		{ mark: 'mba_intention', title: '是否有意向报考复旦MBA', type: 'select', must: true, selectOptions: ['已报考', '暂无意向', '有意向，正在了解'], desc: '请选择您的报考意向', ext: { condition: { field: 'is_gsxy_student', value: '否' } } },
		{ mark: 'study_info', title: '您的最高学历', type: 'select', must: true, selectOptions: ['大专', '本科', '硕士', '博士', '海外学历', '其他'], desc: '请选择您的最高学历', ext: { condition: { field: 'is_gsxy_student', value: '否' } } },
		{ mark: 'comefrom', title: '了解本次活动的渠道', type: 'select', must: true, selectOptions: ['复旦管院官微', '复旦管院同学校友推荐', '其他'], desc: '请选择您的渠道', ext: { condition: { field: 'is_gsxy_student', value: '否' } } },
		{ mark: 'interested_topics', title: '对本场活动感兴趣的话题/领域', type: 'textarea', must: false, max: 500, desc: '请简要描述您感兴趣的话题或领域（选填）' }
	],

}