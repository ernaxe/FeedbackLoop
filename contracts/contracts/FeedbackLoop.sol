// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract FeedbackLoop {
    struct Campaign {
        address creator;
        string title;
        string question;
        uint256 rewardPerFeedback;
        uint256 maxFeedbacks;
        uint256 collected;
        bool active;
        uint256 createdAt;
    }

    struct Feedback {
        bytes32 anonId;
        uint256 campaignId;
        string content;
        uint8 rating;
        uint256 createdAt;
    }

    Campaign[] public campaigns;
    Feedback[] public feedbacks;
    mapping(uint256 => mapping(address => bool)) public hasGiven;
    mapping(address => uint256[]) private myCampaigns;

    function createCampaign(string calldata title, string calldata question, uint256 maxFeedbacks) external payable returns (uint256) {
        require(maxFeedbacks > 0, "Need max");
        uint256 reward = maxFeedbacks > 0 ? msg.value / maxFeedbacks : 0;
        uint256 id = campaigns.length;
        campaigns.push(Campaign(msg.sender, title, question, reward, maxFeedbacks, 0, true, block.timestamp));
        myCampaigns[msg.sender].push(id);
        return id;
    }

    function submitFeedback(uint256 campaignId, string calldata content, uint8 rating) external returns (uint256) {
        Campaign storage c = campaigns[campaignId];
        require(c.active, "Not active");
        require(!hasGiven[campaignId][msg.sender], "Already submitted");
        require(c.collected < c.maxFeedbacks, "Campaign full");
        require(rating >= 1 && rating <= 5, "Rating 1-5");
        hasGiven[campaignId][msg.sender] = true;
        c.collected++;
        bytes32 anonId = keccak256(abi.encodePacked(msg.sender, campaignId));
        feedbacks.push(Feedback(anonId, campaignId, content, rating, block.timestamp));
        if (c.rewardPerFeedback > 0) payable(msg.sender).transfer(c.rewardPerFeedback);
        if (c.collected >= c.maxFeedbacks) c.active = false;
        return feedbacks.length - 1;
    }

    function getCampaign(uint256 id) external view returns (Campaign memory) { return campaigns[id]; }
    function getFeedback(uint256 id) external view returns (Feedback memory) { return feedbacks[id]; }
    function getMyCampaigns() external view returns (uint256[] memory) { return myCampaigns[msg.sender]; }
    function totalCampaigns() external view returns (uint256) { return campaigns.length; }
    function totalFeedbacks() external view returns (uint256) { return feedbacks.length; }
}
