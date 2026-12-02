// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract MultiSigContract {
    mapping(address => bool) public isSigner;
    uint256 public immutable threshold;
    IERC20 public immutable token;


    struct Transaction {
        address to;
        uint256 amount;
        bool executed;
        uint256 signatures;
        mapping(address => bool) signed;
    }

    Transaction[] public transactions;

    event TransactionStarted(uint256 indexed id, address to, uint256 amount);
    event TransactionSigned(uint256 indexed id, address indexed signer);
    event TransactionRevoked(uint256 indexed id, address indexed signer);
    event TransactionExecuted(uint256 indexed id);


    constructor(address _token,  address[] memory _signers, uint256 _threshold) {
        require(_threshold > 0 && _threshold <= _signers.length);

        for(uint256 i = 0; i < _signers.length; i++) {
            address add = _signers[i];

            require(add != address(0), "Zero address");
            require(!isSigner[add], "Duplicate signer");

            isSigner[add] = true;
        }
        threshold = _threshold;
        token = IERC20(_token);
    }


    function start(address to, uint256 amount) external onlySigner returns (uint256 id) {
        require(to != address(0), "zero addr");
        Transaction storage curr =transactions.push();
        curr.to = to;
        curr.amount = amount;
        emit TransactionStarted(transactions.length - 1, to, amount);
        return transactions.length - 1;
    }

    function sign(uint256 id) external onlySigner onlyNotExecuted(id){
        Transaction storage curr = transactions[id];
        require(curr.signed[msg.sender] == false);
        curr.signed[msg.sender] = true;
        curr.signatures++;
        emit TransactionSigned(id, msg.sender);
    }

    function execute(uint256 id) external onlySigner onlyNotExecuted(id) {
        Transaction storage curr = transactions[id];
        require(curr.signatures >= threshold);
        curr.executed = true;
        emit TransactionExecuted(id);
        require(token.transfer(curr.to, curr.amount));
    }

    function revoke(uint256 id) external onlySigner onlyNotExecuted(id) {
        Transaction storage curr = transactions[id];
        require(curr.signed[msg.sender] == true);
        curr.signed[msg.sender] = false;
        curr.signatures--;
        emit TransactionRevoked(id, msg.sender);
    }

    

    modifier onlySigner() {
        require(isSigner[msg.sender], "Not a signer");
        _;
    }

    modifier onlyNotExecuted(uint256 id) {
        Transaction storage curr = transactions[id];
        require(curr.executed == false);
        _;
    }

}
