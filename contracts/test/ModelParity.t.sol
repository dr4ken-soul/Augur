// SPDX-License-Identifier: MIT
pragma solidity 0.8.29;

import { Test } from "forge-std/Test.sol";
import { AugurModelV1 } from "../src/AugurModelV1.sol";

/// @notice Vectors generated directly from model/artifacts/model-v1.json.
contract ModelParityTest is Test {
    AugurModelV1 model;
    function setUp() public { model = new AugurModelV1(); }
    function _check(int64[8] memory features, int256 expected) internal view {
        assertEq(model.infer(features), expected);
    }
    function testOffChainOnChainParityVectors() public view {
        _check([int64(-81741),int64(-112737),int64(165024),int64(223554),int64(-139088),int64(507695),int64(-394975),int64(41667)], -3202216);
        _check([int64(-176928),int64(221570),int64(180212),int64(173966),int64(77722),int64(439908),int64(-177305),int64(41667)], -2923198);
        _check([int64(617851),int64(466656),int64(782478),int64(223040),int64(558123),int64(826011),int64(0),int64(41667)], -2025454);
        _check([int64(-84008),int64(-248284),int64(2031669),int64(579413),int64(919851),int64(2509217),int64(-411286),int64(41667)], -761176);
        _check([int64(-25853),int64(1107731),int64(3177389),int64(625142),int64(1001199),int64(2044667),int64(-68428),int64(41667)], -811088);
        _check([int64(-203844),int64(-431632),int64(820413),int64(406442),int64(-418215),int64(1323607),int64(-924868),int64(41667)], -3186976);
        _check([int64(-956684),int64(-1507947),int64(-2676705),int64(282332),int64(-1632826),int64(2486855),int64(-2743301),int64(41667)], -3452711);
        _check([int64(508901),int64(25005),int64(-1539671),int64(341117),int64(-279121),int64(1832719),int64(-2450299),int64(41667)], -3199347);
    }
    function testFuzzInferenceIsBounded(int256 value) public view {
        value = bound(value, -20_000_000, 20_000_000);
        int64[8] memory features;
        for (uint256 index = 0; index < 8; ++index) features[index] = int64(value);
        int256 result = model.infer(features);
        assertTrue(result < type(int256).max);
        assertTrue(result > type(int256).min);
    }
}
