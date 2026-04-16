/**
 * Notes: AI问答记录实体
 * Ver : CCMiniCloud Framework 2.0.1 ALL RIGHTS RESERVED BY cclinux0730 (wechat)
 * Date: 2025-11-12
 */

const BaseProjectModel = require('./base_project_model.js');

class AiQaModel extends BaseProjectModel {

}

// 集合名
AiQaModel.CL = BaseProjectModel.C('ai_qa');

AiQaModel.DB_STRUCTURE = {
	_pid: 'string|true',
	AI_QA_ID: 'string|true',

	AI_QA_USER_ID: 'string|true|comment=提问用户ID',
	AI_QA_USER_NAME: 'string|false|comment=用户名称冗余',

	AI_QA_QUESTION: 'string|true|comment=用户问题',
	AI_QA_ANSWER: 'string|true|comment=AI回答',

	AI_QA_MODEL: 'string|false|default=coze|comment=使用的AI模型',
	AI_QA_TOKENS: 'int|false|default=0|comment=消耗的token数',

	AI_QA_STATUS: 'int|true|default=1|comment=状态 0=已删除 1=正常 2=已屏蔽',
	AI_QA_IS_FAV: 'int|true|default=0|comment=是否收藏 0/1',
	AI_QA_RATING: 'int|false|default=0|comment=用户评分 0-5',

	AI_QA_RESPONSE_TIME: 'int|false|default=0|comment=响应时间(ms)',
	AI_QA_ERROR: 'string|false|comment=错误信息',

	AI_QA_VIEW_CNT: 'int|true|default=0|comment=查看次数',

	AI_QA_OBJ: 'object|true|default={}|comment=扩展字段',

	AI_QA_ADD_TIME: 'int|true',
	AI_QA_EDIT_TIME: 'int|true',
	AI_QA_ADD_IP: 'string|false',
	AI_QA_EDIT_IP: 'string|false',
};

// 字段前缀
AiQaModel.FIELD_PREFIX = "AI_QA_";

/**
 * 状态 0=已删除 1=正常 2=已屏蔽
 */
AiQaModel.STATUS = {
	DEL: 0,
	COMM: 1,
	BLOCK: 2,
};

module.exports = AiQaModel;

