import { EC2Client, RunInstancesCommand, DescribeInstancesCommand, TerminateInstancesCommand } from '@aws-sdk/client-ec2';
import { config } from '../config';
import { InstanceTier } from '../types';

const ec2 = new EC2Client({ region: config.AWS_REGION });

export interface InstanceInfo {
  instanceId: string;
  status: string;
  publicIp?: string;
}

export async function provisionInstance(tier: InstanceTier): Promise<InstanceInfo> {
  const cmd = new RunInstancesCommand({
    ImageId: config.AMI_ID,
    InstanceType: (tier === 'pro' ? config.INSTANCE_TYPE_PRO : config.INSTANCE_TYPE_ULTRA) as any,
    MinCount: 1,
    MaxCount: 1,
    UserData: Buffer.from('#!/bin/bash\nsudo systemctl start sunshine\n').toString('base64'),
  });

  try {
    const res = await ec2.send(cmd);
    const instance = res.Instances?.[0];
    return {
      instanceId: instance?.InstanceId || '',
      status: instance?.State?.Name || 'unknown',
    };
  } catch (error) {
    console.error('Failed to provision:', error);
    throw error;
  }
}

export async function getInstanceStatus(instanceId: string): Promise<InstanceInfo> {
  const cmd = new DescribeInstancesCommand({ InstanceIds: [instanceId] });
  const res = await ec2.send(cmd);
  const instance = res.Reservations?.[0]?.Instances?.[0];

  return {
    instanceId: instance?.InstanceId || '',
    status: instance?.State?.Name || 'unknown',
    publicIp: instance?.PublicIpAddress,
  };
}

export async function terminateInstance(instanceId: string): Promise<void> {
  const cmd = new TerminateInstancesCommand({ InstanceIds: [instanceId] });
  await ec2.send(cmd);
}
