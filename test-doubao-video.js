/**
 * 豆包视频生成 API 测试脚本
 * 
 * 使用前请先安装依赖：npm install axios
 * 并设置环境变量：export DOUBAO_API_KEY="your_api_key"
 */

// 使用 Node.js 内置 fetch API (Node 18+)

const BASE_URL = 'https://ark.cn-beijing.volces.com/api/v3';
const MODEL = 'doubao-seedance-1-0-lite-241216'; // 使用 lite 版本测试（免费额度）
const API_KEY = process.env.DOUBAO_API_KEY;

if (!API_KEY) {
  console.error('❌ 错误：请设置环境变量 DOUBAO_API_KEY');
  console.error('');
  console.error('设置方法：');
  console.error('  export DOUBAO_API_KEY="your_api_key"');
  console.error('');
  console.error('获取 API Key 的步骤：');
  console.error('  1. 访问 https://console.volcengine.com/ark/');
  console.error('  2. 注册并登录火山引擎账号');
  console.error('  3. 进入「API Key 管理」页面');
  console.error('  4. 点击「创建 API Key」');
  console.error('  5. 复制生成的 API Key');
  console.error('');
  process.exit(1);
}

/**
 * 创建视频生成任务
 */
async function createVideoTask(prompt) {
  try {
    console.log('📝 创建视频生成任务...');
    console.log('提示词:', prompt);
    
    const response = await fetch(
      `${BASE_URL}/contents/generations/tasks`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: MODEL,
          content: [
            {
              type: 'text',
              text: prompt
            }
          ]
        })
      }
    );
    
    const data = await response.json();
    
    if (!response.ok) {
      console.error('❌ 创建任务失败:');
      console.error('状态码:', response.status);
      console.error('错误信息:', JSON.stringify(data, null, 2));
      throw new Error(`API 返回错误: ${response.status}`);
    }
    
    console.log('✅ 任务创建成功!');
    console.log('任务 ID:', data.task_id);
    return data.task_id;
  } catch (error) {
    console.error('❌ 创建任务失败:', error.message);
    throw error;
  }
} catch (error) {
    console.error('❌ 创建任务失败:');
    if (error.response) {
      console.error('状态码:', error.response.status);
      console.error('错误信息:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.error(error.message);
    }
    throw error;
  }
}

/**
 * 查询任务状态
 */
async function getTaskStatus(taskId) {
  try {
    const response = await fetch(
      `${BASE_URL}/contents/generations/tasks/${taskId}`,
      {
        headers: {
          'Authorization': `Bearer ${API_KEY}`
        }
      }
    );
    
    const data = await response.json();
    
    if (!response.ok) {
      console.error('❌ 查询任务状态失败:');
      console.error('状态码:', response.status);
      console.error('错误信息:', JSON.stringify(data, null, 2));
      throw new Error(`API 返回错误: ${response.status}`);
    }
    
    return data;
  } catch (error) {
    console.error('❌ 查询任务状态失败:', error.message);
    throw error;
  }
} catch (error) {
    console.error('❌ 查询任务状态失败:');
    if (error.response) {
      console.error('状态码:', error.response.status);
      console.error('错误信息:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.error(error.message);
    }
    throw error;
  }
}

/**
 * 轮询任务直到完成
 */
async function waitForCompletion(taskId, maxWaitTime = 300000) {
  console.log('\n⏳ 等待视频生成完成...');
  const startTime = Date.now();
  const pollInterval = 5000; // 5秒轮询一次
  
  while (Date.now() - startTime < maxWaitTime) {
    const status = await getTaskStatus(taskId);
    console.log(`状态: ${status.status} | 已等待: ${Math.floor((Date.now() - startTime) / 1000)}秒`);
    
    if (status.status === 'succeeded') {
      console.log('\n🎉 视频生成成功!');
      console.log('视频 URL:', status.video_url || status.result?.video_url);
      return status;
    } else if (status.status === 'failed') {
      console.error('\n❌ 视频生成失败');
      console.error('错误信息:', status.error || status.message);
      throw new Error('视频生成失败');
    } else if (status.status === 'canceled') {
      console.error('\n⚠️  任务已取消');
      throw new Error('任务已取消');
    }
    
    // 等待后再次查询
    await new Promise(resolve => setTimeout(resolve, pollInterval));
  }
  
  throw new Error('等待超时');
}

/**
 * 主测试函数
 */
async function main() {
  console.log('='.repeat(60));
  console.log('🧪 豆包视频生成 API 测试');
  console.log('='.repeat(60));
  console.log(`📡 API 地址: ${BASE_URL}`);
  console.log(`🤖 模型: ${MODEL}`);
  console.log('='.repeat(60));
  console.log('');
  
  const testPrompt = '一只可爱的小猫在草地上玩耍';
  
  try {
    // 创建任务
    const taskId = await createVideoTask(testPrompt);
    
    // 等待完成
    const result = await waitForCompletion(taskId);
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ 测试成功完成!');
    console.log('='.repeat(60));
    console.log('完整结果:', JSON.stringify(result, null, 2));
    
  } catch (error) {
    console.log('\n' + '='.repeat(60));
    console.log('❌ 测试失败');
    console.log('='.repeat(60));
    process.exit(1);
  }
}

// 运行测试
main();
