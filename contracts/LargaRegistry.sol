// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title LargaRegistry
 * @notice Gas-optimized Polygon Layer-2 smart contract for Larga:
 *         - Immutable transportation ticket stamp issuance, boarding, and refunds
 *         - Confirmed geographical destination visit proofs
 *         - Non-transferable (Soulbound) Travel Achievement Badges
 *
 * Ready for deployment on Polygon Amoy Testnet (chainId 80002) or Polygon PoS Mainnet (chainId 137)
 * using Hardhat or Foundry, and consumed in the frontend via Viem.
 */
contract LargaRegistry {
    enum TicketState {
        None,
        Issued,
        Boarded,
        Refunded
    }

    struct TicketStamp {
        address owner;
        bytes32 contentHash;
        uint64 issuedAt;
        uint64 boardedAt;
        uint32 farePhpCentavos;
        TicketState state;
    }

    struct VisitStamp {
        address traveler;
        bytes32 destinationHash;
        uint64 confirmedAt;
    }

    struct BadgeStamp {
        address traveler;
        bytes32 badgeHash;
        uint64 mintedAt;
    }

    struct ChainAnchor {
        address traveler;
        bytes32 chainHeadHash;
        uint32 blockCount;
        uint64 anchoredAt;
    }

    address public admin;
    address public relayer;

    mapping(address => bool) public trustedOperators;
    mapping(bytes32 => TicketStamp) public tickets;
    mapping(address => mapping(bytes32 => VisitStamp)) public visits;
    mapping(address => mapping(bytes32 => BadgeStamp)) public soulboundBadges;
    mapping(address => mapping(bytes32 => ChainAnchor)) public chainAnchors;
    mapping(address => bytes32) public latestChainHead;

    constructor() {
        admin = msg.sender;
        relayer = msg.sender;
    }

    event TicketStamped(
        bytes32 indexed ticketHash,
        address indexed owner,
        uint32 farePhpCentavos,
        uint64 timestamp
    );
    event TicketBoarded(bytes32 indexed ticketHash, address indexed owner, uint64 timestamp);
    event TicketRefunded(bytes32 indexed ticketHash, address indexed owner, uint64 timestamp);
    event VisitConfirmed(
        address indexed traveler,
        bytes32 indexed destinationHash,
        uint64 timestamp
    );
    event SoulboundBadgeMinted(
        address indexed traveler,
        bytes32 indexed badgeHash,
        uint64 timestamp
    );
    event ChainHeadAnchored(
        address indexed traveler,
        bytes32 indexed chainHeadHash,
        uint32 blockCount,
        uint64 timestamp
    );
    event TrustedOperatorUpdated(address indexed operator, bool trusted);
    event RelayerUpdated(address indexed newRelayer);

    error TicketAlreadyExists();
    error TicketNotFound();
    error NotTicketOwner();
    error InvalidTicketState();
    error BadgeAlreadyMinted();
    error NotAuthorized();

    function setTrustedOperator(address operator, bool trusted) external {
        if (msg.sender != admin) revert NotAuthorized();
        trustedOperators[operator] = trusted;
        emit TrustedOperatorUpdated(operator, trusted);
    }

    function setRelayer(address newRelayer) external {
        if (msg.sender != admin) revert NotAuthorized();
        relayer = newRelayer;
        emit RelayerUpdated(newRelayer);
    }

    /**
     * @notice Sponsored (gasless) Soulbound Badge minting callable by Larga's relayer
     *         so everyday commuters pay zero gas for verified badges.
     */
    function mintSoulboundBadgeFor(address traveler, bytes32 badgeHash) external {
        if (msg.sender != relayer && msg.sender != admin) revert NotAuthorized();
        if (soulboundBadges[traveler][badgeHash].mintedAt != 0) revert BadgeAlreadyMinted();

        uint64 nowTs = uint64(block.timestamp);
        soulboundBadges[traveler][badgeHash] = BadgeStamp({
            traveler: traveler,
            badgeHash: badgeHash,
            mintedAt: nowTs
        });

        emit SoulboundBadgeMinted(traveler, badgeHash, nowTs);
    }

    function issueTicketStamp(bytes32 ticketHash, uint32 farePhpCentavos) external {
        if (tickets[ticketHash].state != TicketState.None) revert TicketAlreadyExists();

        uint64 nowTs = uint64(block.timestamp);
        tickets[ticketHash] = TicketStamp({
            owner: msg.sender,
            contentHash: ticketHash,
            issuedAt: nowTs,
            boardedAt: 0,
            farePhpCentavos: farePhpCentavos,
            state: TicketState.Issued
        });

        emit TicketStamped(ticketHash, msg.sender, farePhpCentavos, nowTs);
    }

    function markTicketBoarded(bytes32 ticketHash) external {
        TicketStamp storage t = tickets[ticketHash];
        if (t.state == TicketState.None) revert TicketNotFound();
        if (t.owner != msg.sender) revert NotTicketOwner();
        if (t.state != TicketState.Issued) revert InvalidTicketState();

        uint64 nowTs = uint64(block.timestamp);
        t.state = TicketState.Boarded;
        t.boardedAt = nowTs;

        emit TicketBoarded(ticketHash, msg.sender, nowTs);
    }

    function markTicketRefunded(bytes32 ticketHash) external {
        TicketStamp storage t = tickets[ticketHash];
        if (t.state == TicketState.None) revert TicketNotFound();
        if (t.owner != msg.sender) revert NotTicketOwner();
        if (t.state != TicketState.Issued) revert InvalidTicketState();

        t.state = TicketState.Refunded;
        emit TicketRefunded(ticketHash, msg.sender, uint64(block.timestamp));
    }

    function confirmVisitStamp(bytes32 destinationHash) external {
        uint64 nowTs = uint64(block.timestamp);
        visits[msg.sender][destinationHash] = VisitStamp({
            traveler: msg.sender,
            destinationHash: destinationHash,
            confirmedAt: nowTs
        });

        emit VisitConfirmed(msg.sender, destinationHash, nowTs);
    }

    function mintSoulboundBadge(bytes32 badgeHash) external {
        if (soulboundBadges[msg.sender][badgeHash].mintedAt != 0) revert BadgeAlreadyMinted();

        uint64 nowTs = uint64(block.timestamp);
        soulboundBadges[msg.sender][badgeHash] = BadgeStamp({
            traveler: msg.sender,
            badgeHash: badgeHash,
            mintedAt: nowTs
        });

        emit SoulboundBadgeMinted(msg.sender, badgeHash, nowTs);
    }

    function verifyTicket(bytes32 ticketHash)
        external
        view
        returns (
            bool exists,
            address owner,
            TicketState state,
            uint64 issuedAt,
            uint64 boardedAt
        )
    {
        TicketStamp storage t = tickets[ticketHash];
        return (t.state != TicketState.None, t.owner, t.state, t.issuedAt, t.boardedAt);
    }

    /**
     * @notice Anchors the latest SHA-256 Travel Chain head hash on Polygon so an entire
     *         batch of off-chain travel records is cryptographically locked in one low-gas tx.
     */
    function anchorChainHead(bytes32 chainHeadHash, uint32 blockCount) external {
        uint64 nowTs = uint64(block.timestamp);
        chainAnchors[msg.sender][chainHeadHash] = ChainAnchor({
            traveler: msg.sender,
            chainHeadHash: chainHeadHash,
            blockCount: blockCount,
            anchoredAt: nowTs
        });
        latestChainHead[msg.sender] = chainHeadHash;

        emit ChainHeadAnchored(msg.sender, chainHeadHash, blockCount, nowTs);
    }

    function verifyChainAnchor(address traveler, bytes32 chainHeadHash)
        external
        view
        returns (bool exists, uint32 blockCount, uint64 anchoredAt)
    {
        ChainAnchor storage a = chainAnchors[traveler][chainHeadHash];
        return (a.anchoredAt != 0, a.blockCount, a.anchoredAt);
    }
}
