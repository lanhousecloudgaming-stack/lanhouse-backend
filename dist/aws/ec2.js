"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.provisionInstance = provisionInstance;
exports.getInstanceStatus = getInstanceStatus;
exports.terminateInstance = terminateInstance;
const client_ec2_1 = require("@aws-sdk/client-ec2");
const config_1 = require("../config");
const ec2 = new client_ec2_1.EC2Client({ region: config_1.config.AWS_REGION });
async function provisionInstance(tier) {
    const cmd = new client_ec2_1.RunInstancesCommand({
        ImageId: config_1.config.AMI_ID,
        InstanceType: (tier === 'pro' ? config_1.config.INSTANCE_TYPE_PRO : config_1.config.INSTANCE_TYPE_ULTRA),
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
    }
    catch (error) {
        console.error('Failed to provision:', error);
        throw error;
    }
}
async function getInstanceStatus(instanceId) {
    const cmd = new client_ec2_1.DescribeInstancesCommand({ InstanceIds: [instanceId] });
    const res = await ec2.send(cmd);
    const instance = res.Reservations?.[0]?.Instances?.[0];
    return {
        instanceId: instance?.InstanceId || '',
        status: instance?.State?.Name || 'unknown',
        publicIp: instance?.PublicIpAddress,
    };
}
async function terminateInstance(instanceId) {
    const cmd = new client_ec2_1.TerminateInstancesCommand({ InstanceIds: [instanceId] });
    await ec2.send(cmd);
}
