// Notes gathered while matching commands against the 2k/2k3 manual and the
// interpreters. Development material only: the build does not include this
// directory, so none of it reaches the published package.

export interface CommandNotes {
  readonly manual?: string
  readonly note?: string
  readonly params?: Readonly<Record<number, string>>
}

export const COMMAND_NOTES: Readonly<Record<number, CommandNotes>> = {
  0: {
    manual: "E:/.REFERENCE/R48-Editor/app/src/main/resources/assets/R2K/CommandsGI_0.scm:17-20",
    note: "Editor insertion placeholder (never stored in event data).",
  },
  10: {
    manual: "E:/.REFERENCE/R48-Editor/app/src/main/resources/assets/R2K/CommandsGI_0.scm:24-27",
    note: "End marker written at the end of a block body.",
  },
  1005: {
    manual: "testbed/out/manual2003/callcommonevent.htm:92-97",
    params: {
      0: "common event called from this battle event (R48 CommandsGI_B.scm:10-14); on a 2k game EasyRPG skips the command before reading the id (game_interpreter_battle.cpp:268-270)",
    },
  },
  1006: {
    manual: "testbed/out/manual2003/forceescape.htm:93-97",
    params: {
      0: "0 the whole party, 1 all enemies, 2 the enemy in enemyIndex (forceescape.htm:97; R48 SchemaScripting.scm:49). Missing rpg_rt_2k domain: the 2000 editor has no force-flee command and EasyRPG returns before the switch on 2k (game_interpreter_battle.cpp:286-288).",
      1: "0-based troop slot, read only for mode 2 (R48 CommandsGI_B.scm:21-22; game_interpreter_battle.cpp:325)",
      2: "do not cancel the flee when the party is pincered or the enemies are surrounded (R48 CommandsGI_B.scm:18,23; game_interpreter_battle.cpp:298)",
    },
  },
  1007: {
    manual: "E:/.REFERENCE/R48-Editor/app/src/main/resources/assets/R2K/CommandsGI_B.scm:25-31",
    params: {
      0: "party member whose next use of commandId repeats (CommandsGI_B.scm:29); skipped when the actor is not in the party (game_interpreter_battle.cpp:350-352)",
      1: "battle command id, looked up in the battle-command list (CommandsGI_B.scm:30; scene_battle_rpg2k3.cpp:2271-2275). Combo only applies to attack/skill/subskill commands (2273-2278).",
      2: "number of uses; the interpreter stores it as-is and reads at least 1 (game_battler.h:1144-1155)",
    },
  },
  1008: {
    manual: "testbed/out/manual2003/changeactorclass.htm:97-102",
    note: "Seven parameters; EasyRPG pads to 7 (game_interpreter.cpp:778 CmdSetup<&Game_Interpreter::CommandChangeClass, 7>). Class id 0 means \"no class\" and is accepted, an unknown nonzero id skips the whole command (game_interpreter.cpp:4152, 4166-4170).",
    params: {
      0: "0 entire party, 1 the actor in actorId, 2 the actor whose id is in the variable in actorId (R48 SchemaScripting.scm:14 get_actors_mode; game_interpreter.cpp:4172). Missing rpg_rt_2k domain: the 2000 editor has no class command and EasyRPG skips this one on 2k (game_interpreter.cpp:4148-4150).",
      1: "Actor id for targetMode 1, variable id for 2; ignored for 0 (R48 CommandsGI_0.scm:688-691; game_interpreter.cpp:4172).",
      2: "Class database id; 0 removes the class, 1+ selects one (changeactorclass.htm:97; R48 CommandsGI_0.scm:693; game_interpreter.cpp:4152).",
      3: "0 keep the current level, 1 set the actor to level 1 (changeactorclass.htm:99; R48 CommandsGI_0.scm:694; game_interpreter.cpp:4153, 4173).",
      4: "0 no change, 1 learn based on level (replaces the old skills), 2 learn additionally (changeactorclass.htm:100; R48 SchemaScripting.scm:43; game_interpreter.cpp:4154).",
      5: "0 no change, 1 halve, 2 set to the level-1 values, 3 set to the current-level values (changeactorclass.htm:101; R48 SchemaScripting.scm:44; game_interpreter.cpp:4155).",
      6: "Show the level-up and new-skill messages (changeactorclass.htm:102; R48 CommandsGI_0.scm:697; game_interpreter.cpp:4156).",
    },
  },
  1009: {
    manual: "testbed/out/manual2003/changebattlecommands.htm:93-97",
    note: "Four parameters; EasyRPG pads to 4 (game_interpreter.cpp:780). The manual notes that [Add] is ignored once the actor already has six battle commands (changebattlecommands.htm:97).",
    params: {
      0: "0 entire party, 1 the actor in actorId, 2 the actor whose id is in the variable in actorId (R48 SchemaScripting.scm:14; game_interpreter.cpp:4200). Missing rpg_rt_2k domain: 2k has no battle command list and EasyRPG skips this command on 2k (game_interpreter.cpp:4193-4195).",
      1: "Actor id for targetMode 1, variable id for 2; ignored for 0 (R48 CommandsGI_0.scm:703-706; game_interpreter.cpp:4200).",
      2: "Battle command database id; 0 is the manual's \"All\" and clears the whole list on Remove, while Add with 0 fails because there is no battle command 0 (changebattlecommands.htm:97; game_actor.cpp:871-876, 891-893).",
      3: "0 remove the command, 1 add it; an Add is silently dropped when the actor already has six commands (changebattlecommands.htm:97; R48 CommandsGI_0.scm:709; game_actor.cpp:882-885).",
    },
  },
  2002: {
    manual: "E:\\.REFERENCE\\EasyRPG-Player\\src\\game_interpreter_map.cpp:883-902",
    note: "Runs the event at a tile as if the player had pressed the action key there. The whole command is skipped when EasyRPG extensions are disabled (`game_interpreter_map.cpp:884-886`). Coordinate slots use ValueOrVariable: mode 0 constant, mode 1 variable (`game_interpreter_shared.cpp:102-128`; ValueEvalMode in `game_interpreter_shared.h:109-114`). The flags slot was added later and is absent from shorter commands (`game_interpreter_map.cpp:891-897`).",
    params: {
      0: "0 constant, 1 variable (`game_interpreter_map.cpp:888`). No domain: ValueOrVariable also accepts Maniac-only indirect and switch modes 2..4, so 0/1 is not a closed runtime set (`game_interpreter_shared.cpp:108-125`).",
      1: "tile x, or a variable id when xMode is 1 (`game_interpreter_map.cpp:888`).",
      2: "0 constant, 1 variable (`game_interpreter_map.cpp:889`); same Maniac caveat as xMode.",
      3: "tile y, or a variable id when yMode is 1 (`game_interpreter_map.cpp:889`).",
      4: "Optional tail of the newer form; bit 0 = turn the event to face the player, other bits unused (`game_interpreter_map.cpp:891-897`). When absent, face_player defaults to true (line 892).",
    },
  },
  2003: {
    manual: "E:\\.REFERENCE\\EasyRPG-Player\\src\\game_interpreter_map.cpp:904-980",
    note: "Calculates a route around obstacles and applies it as a move route. The handler documents its own layout at `game_interpreter_map.cpp:911-923`; the dispatcher guarantees 13 parameters (`game_interpreter_map.cpp:250-251`). After listCount the payload is variable length: inline ignored event ids, then an optional (frequency mode, frequency value) pair (`game_interpreter_map.cpp:945-962`), so the signature stops at the fixed 13 slots.",
    params: {
      0: "ValueOrVariable mode for the moving event id: 0 constant, 1 variable (`game_interpreter_map.cpp:930`).",
      1: "event to move, or a variable id selected by eventMode (`game_interpreter_map.cpp:930, 964`).",
      2: "ValueOrVariable mode for destX (`game_interpreter_map.cpp:931`).",
      3: "target tile x, or variable id (`game_interpreter_map.cpp:931`).",
      4: "ValueOrVariable mode for destY (`game_interpreter_map.cpp:932`).",
      5: "target tile y, or variable id (`game_interpreter_map.cpp:932`).",
      6: "ValueOrVariable mode for the pathfinding iteration limit (`game_interpreter_map.cpp:933`).",
      7: "iteration limit, or variable id (`game_interpreter_map.cpp:933`).",
      8: "ValueOrVariable mode for the maximum route length (`game_interpreter_map.cpp:934`).",
      9: "maximum route length in tiles, or variable id (`game_interpreter_map.cpp:934`).",
      10: "1 wait while moving, 2 allow diagonal, 4 debug log, 8 skip the command if already moving, 16 mark the generated route skippable (`game_interpreter_map.cpp:936-941`).",
      11: "0 = ignored event ids follow inline; any other value is passed to ValueOrVariable with listCount and must resolve to a variable id holding the list length (`game_interpreter_map.cpp:945-957`). Not a closed set: 1..4 are ValueEvalMode values and 2..4 need the Maniac patch.",
      12: "in inline mode, the number of event ids that follow at parameters[13..13+listCount-1]; in variable mode it is the argument to ValueOrVariable (`game_interpreter_map.cpp:945-957`).",
    },
  },
  2050: {
    manual: "E:\\.REFERENCE\\liblcf\\src\\generated\\lcf\\rpg\\eventcommand.h:162",
    note: "Reserved by liblcf and listed in the editor command data (three slots), but EasyRPG Player has no CommandEasyRpgCallMovementAction method and no CmdSetup entry. The code falls through the default of Game_Interpreter::ExecuteCommand and is skipped (`game_interpreter.cpp:837-838`), so the slot meanings below are editor data only and are not confirmed by any interpreter read.",
    params: {
      0: "event id (editor slot name only; no Player handler).",
      1: "movement action id (editor slot name only; no Player handler).",
      2: "wait for the action (editor slot name only; no Player handler).",
    },
  },
  2051: {
    manual: "E:\\.REFERENCE\\EasyRPG-Player\\src\\game_interpreter_map.cpp:982-1032",
    note: "Waits until the target event finishes its current move route, or yields after failureLimit failed steps. All three operand slots are pairs: mode (0 constant, 1 variable) then value (`game_interpreter_map.cpp:994-996`).",
    params: {
      0: "ValueOrVariable mode for the watched event id (`game_interpreter_map.cpp:994`).",
      1: "event to wait for, or a variable id selected by eventMode (`game_interpreter_map.cpp:994, 1001`).",
      2: "ValueOrVariable mode for failureLimit (`game_interpreter_map.cpp:995`).",
      3: "give up after this many failed move steps; 0 waits indefinitely (`game_interpreter_map.cpp:995, 1019`).",
      4: "ValueOrVariable mode for outputVariable (`game_interpreter_map.cpp:996`).",
      5: "variable that receives 1 on success; only written when the resolved id is greater than 0 (`game_interpreter_map.cpp:1010-1014`), but the slot is still read unconditionally at line 996.",
    },
  },
  2052: {
    manual: "E:\\.REFERENCE\\liblcf\\src\\generated\\lcf\\rpg\\eventcommand.h:164",
    note: "Reserved by liblcf and listed in the editor command data (four slots), but EasyRPG Player has no CommandEasyRpgAnimateVariable method and no CmdSetup entry; the code is skipped by the default at `game_interpreter.cpp:837-838`. Slot meanings are editor data only. In particular the operation ids are not documented in the available source, so no domain is asserted.",
    params: {
      0: "variable to animate (editor slot name only; no Player handler).",
      1: "animation operation, numeric ids unknown (editor data only).",
      2: "operand mode (editor data only).",
      3: "operand value (editor data only).",
    },
  },
  2053: {
    manual: "E:\\.REFERENCE\\EasyRPG-Player\\src\\game_interpreter.cpp:6048-6151",
    note: "Turns a runtime compatibility patch on or off. The flag is named in com.string, or given numerically when the string is empty (`game_interpreter.cpp:6069-6080`). Flag value uses ValueOrVariable (`game_interpreter.cpp:6070`). The numeric switch has cases 1..8 and returns without doing anything for anything else (`game_interpreter.cpp:6087-6145`), but parameter 2 is ignored whenever the name string is non-empty, and `active` cannot inspect com.string, so flagId deliberately has no domain.",
    params: {
      0: "ValueOrVariable mode for value (`game_interpreter.cpp:6070`).",
      1: "0 turns the flag off, any nonzero value turns it on (`game_interpreter.cpp:6088-6143`).",
      2: "numeric flag 1 destiny, 2 dynrpg, 3 maniac, 4 common-this, 5 pic-unlock, 6 key-patch, 7 rpg2k3-cmds, 8 rpg2k-battle (`game_interpreter.cpp:6057-6067, 6087-6143`). Only read when com.string is empty (`game_interpreter.cpp:6073-6074`); a third slot written alongside a name is stale, which is why no enum domain is attached.",
    },
  },
  2055: {
    manual: "E:\\.REFERENCE\\EasyRPG-Player\\src\\game_interpreter.cpp:6153-6380",
    note: "Reads or edits JSON stored in a game string. The dispatcher declares 8 parameters (`game_interpreter.cpp:831-832`), but the handler unconditionally reads parameters[8], [9] and [10] (`game_interpreter.cpp:6206, 6230`), and the editor writes 11 slots; this signature covers all 11. Operation and target type are read through ValueOrVariable, so their numeric domain only applies when the preceding mode slot selects a constant.",
    params: {
      0: "ValueOrVariable mode for operation: 0 constant, 1 variable (`game_interpreter.cpp:6198`).",
      1: "0 Get, 1 Set, 2 GetLength, 3 GetKeys, 4 GetType, 5 Remove, 6 Push, 7 Pop, 8 Contains; the default branch warns and does nothing (`game_interpreter.cpp:6250-6367`). The slot is a variable id when operationMode is 1.",
      2: "0 = JSON text taken from com.string, 1 = direct string id, 2 = variable holding the string id (`game_interpreter.cpp:6208-6219`). Values 3..5 are offset ValueEvalMode values (indirect, switch, switch-indirect) and need the Maniac patch, so the set is not modelled as closed.",
      3: "for sourceType 0 this is the number of characters read from com.string at the current position (`game_strings.h:230-241`); otherwise it is a string id or variable id (`game_interpreter.cpp:6208-6219`).",
      4: "ValueOrVariable mode for targetType (`game_interpreter.cpp:6227`).",
      5: "0 switch, 1 variable, 2 string; the helper switches warn and fail for anything else (`game_interpreter.cpp:6165-6196`). Type 2 additionally requires the Maniac patch, otherwise the command returns early (`game_interpreter.cpp:6243-6246`).",
      6: "ValueOrVariable mode for targetId (`game_interpreter.cpp:6228`).",
      7: "switch, variable or string id that receives/provides the value, selected by targetType (`game_interpreter.cpp:6227-6228`).",
      8: "JSON pointer source, matching StringEvalMode: 0 Text (slice of com.string), 1 Direct string id, 2 Indirect through a variable (`game_strings.h:62-66, 232-249`; `game_interpreter.cpp:6206`). The switch default returns an empty string, which then fails the pointer check (line 6239).",
      9: "for pathMode 0 the number of characters to read from com.string; otherwise the string id or variable id (`game_strings.h:233-246`).",
      10: "1/2 Extract command codes from the path (2 also renders numbers as hex), 4 pretty-print the result, 8 wrap GetKeys output in a \"keys\" object (`game_interpreter.cpp:6231-6237, 6285, 6369-6375`).",
    },
  },
  2056: {
    manual: "E:\\.REFERENCE\\EasyRPG-Player\\src\\game_interpreter.cpp:6382-6415",
    note: "Copies an event from the current or another map to a target tile and optionally gives the clone a new event id. The handler returns early when fewer than 8 parameters are present, then reads pairs [0..9] (`game_interpreter.cpp:6387-6395`). The clone name comes from com.string; only the Maniac build of CommandStringOrVariable consults parameters[10]/[11] (`game_interpreter.cpp:6397`; `game_interpreter_shared.cpp:153-165`), so the editor layout ends at the ten slots below.",
    params: {
      0: "ValueOrVariable mode for srcMap (`game_interpreter.cpp:6391`).",
      1: "source map id, or variable id; 0 means the current map (`game_interpreter.cpp:6391, 6399-6400`).",
      2: "ValueOrVariable mode for srcEvent (`game_interpreter.cpp:6392`).",
      3: "source event id, or variable id (`game_interpreter.cpp:6392`).",
      4: "ValueOrVariable mode for the target x (`game_interpreter.cpp:6393`).",
      5: "target tile x, or variable id (`game_interpreter.cpp:6393`).",
      6: "ValueOrVariable mode for the target y (`game_interpreter.cpp:6394`).",
      7: "target tile y, or variable id (`game_interpreter.cpp:6394`).",
      8: "ValueOrVariable mode for the clone event id (`game_interpreter.cpp:6395`).",
      9: "event id to assign to the clone, or variable id (`game_interpreter.cpp:6395, 6412`).",
    },
  },
  2057: {
    manual: "E:\\.REFERENCE\\EasyRPG-Player\\src\\game_interpreter.cpp:6417-6431",
    note: "Removes a cloned/created map event. 0 and the CharThisEvent sentinel are replaced with the calling event id (`game_interpreter.cpp:6422-6426`).",
    params: {
      0: "ValueOrVariable mode for eventId: 0 constant, 1 variable (`game_interpreter.cpp:6422`).",
      1: "event to destroy, or variable id; 0 / CharThisEvent means this event (`game_interpreter.cpp:6422-6426`).",
    },
  },
  2058: {
    manual: "E:\\.REFERENCE\\liblcf\\src\\generated\\lcf\\rpg\\eventcommand.h:169",
    note: "Reserved by liblcf, but EasyRPG Player has neither a handler nor a CmdSetup entry and the editor command data lists no parameters. The code is skipped by the default at `game_interpreter.cpp:837-838`; an empty parameter list records that there is no interpreter-supported slot to validate.",
  },
  3001: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:98",
    note: "Reads an existing save slot and writes its date/level into variables; the four face-picture ids reuse the same slot list as the save screen (game_interpreter.cpp:4476-4553).",
    params: {
      0: "0 constant slot, 1 slot number is in the variable at parameter 1 (game_interpreter.cpp:4487-4489).",
      1: "Save slot; 0 or less is ignored (game_interpreter.cpp:4489).",
      2: "Variable receiving YYMMDD; 0 when the slot is empty and 8991230 when the save is corrupt (game_interpreter.cpp:4484-4508).",
      3: "Variable receiving HHMMSS (game_interpreter.cpp:4515).",
      4: "Variable receiving the party leader level (game_interpreter.cpp:4516).",
      5: "Variable receiving the party leader HP (game_interpreter.cpp:4517).",
      6: "Written as 0 by the editor and never read by the handler, which jumps from parameter 5 to parameter 7 (game_interpreter.cpp:4519-4526).",
      7: "0 constant face picture ids below, 1 each face id is a variable id (game_interpreter.cpp:4526; commands.json cross-check).",
      8: "Picture id the first saved face is drawn on, or a variable id when pictureMode is 1; 0 or less leaves the picture alone (game_interpreter.cpp:4523-4534).",
      9: "Picture id for the second saved face, or a variable id; 0 or less leaves it alone (game_interpreter.cpp:4523-4534).",
      10: "Picture id for the third saved face, or a variable id; 0 or less leaves it alone (game_interpreter.cpp:4523-4534).",
      11: "Picture id for the fourth saved face, or a variable id; 0 or less leaves it alone (game_interpreter.cpp:4523-4534).",
    },
  },
  3002: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:99",
    note: "Starts an asynchronous save; the result is written only when the caller asked for it (game_interpreter.cpp:4556-4574).",
    params: {
      0: "0 constant slot, 1 slot number is in the variable at parameter 1 (game_interpreter.cpp:4561-4565).",
      1: "Save slot; 0 or less is ignored (game_interpreter.cpp:4561-4565).",
      2: "0 do not report the result, 1 write it to the variable below; any nonzero value is treated as 1 (game_interpreter.cpp:4567).",
      3: "Variable receiving 1 on success or 0 on failure, written after the save completes; the handler passes -1 when receiveMode is 0 (game_interpreter.cpp:4567; commands.json cross-check).",
    },
  },
  3003: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:100",
    note: "Loads a slot and leaves the actual load to the next frame (game_interpreter.cpp:4576-4605).",
    params: {
      0: "0 constant slot, 1 slot number is in the variable at parameter 1 (game_interpreter.cpp:4581).",
      1: "Save slot; 0 or less is ignored (game_interpreter.cpp:4579-4584).",
      2: "1 skips the save-file existence check; EasyRPG notes that this mode is not implemented and can crash (game_interpreter.cpp:4587-4589).",
    },
  },
  3004: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:101",
    note: "No parameters and no effect in EasyRPG (game_interpreter.cpp:4607-4610).",
  },
  3005: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:102",
    note: "Writes the current mouse position to two variables (game_interpreter.cpp:4612-4635).",
    params: {
      0: "Variable receiving the mouse X coordinate (game_interpreter.cpp:4634).",
      1: "Variable receiving the mouse Y coordinate (game_interpreter.cpp:4635).",
    },
  },
  3006: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:103",
    note: "The 241028 editor offers a constant/variable coordinate pair, but EasyRPG has no implementation: the handler only warns and reads no parameter (game_interpreter.cpp:4637-4643). Slot meanings are not modelled.",
    params: {
      0: "0 constant, 1 variable (commands.json cross-check); EasyRPG has no handler, so the slot is recorded but its effect is unproven (game_interpreter.cpp:4637-4643).",
      1: "Not modelled; the interpretation is unproven because the handler reads nothing (game_interpreter.cpp:4637-4643).",
      2: "Not modelled; the interpretation is unproven because the handler reads nothing (game_interpreter.cpp:4637-4643).",
    },
  },
  3007: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:104",
    note: "Draws text through the Maniacs string-window layer. The displayed text lives in com.string, split by 0x01/0x02/0x03 markers, and parameter 22 selects a string variable only when the command has at least 23 slots; the 241028 layout has 22, so that tail (and the independent height at parameter 23) is not modelled (game_interpreter.cpp:4745-4770, 4679-4685).",
    params: {
      0: "Four-bit groups: 0 picture id, 1 x and y, 2 zoom, 3 top transparency, 4 width and height, 5 font size, 24-27 origin; bit 28 marks the optional independent height (game_interpreter.cpp:4651-4664, 4698, 4726-4738; game_interpreter_shared.cpp:101-137).",
      1: "Picture id from group 0; 0 or less is rejected (game_interpreter.cpp:4651-4655).",
      2: "X coordinate or variable id from group 1; the handler also reads y from group 1, a quirk of this version (game_interpreter.cpp:4661).",
      3: "Y coordinate or variable id from group 1 (game_interpreter.cpp:4662).",
      4: "Width magnification from group 2; the same value is used for height unless the independent-height bit is set (game_interpreter.cpp:4663, 4678-4685).",
      5: "Transparency from group 3; EasyRPG applies the same value to the bottom half (game_interpreter.cpp:4664-4666).",
      6: "Red tint component, read directly (game_interpreter.cpp:4667).",
      7: "Green tint component, read directly (game_interpreter.cpp:4668).",
      8: "Blue tint component, read directly (game_interpreter.cpp:4669).",
      9: "Saturation, read directly (game_interpreter.cpp:4670).",
      10: "0 none, 1 rotation, 2 wave, 3 fixed angle (lcf::rpg::SavePicture::Effect_maniac_fixed_angle); read directly (game_interpreter.cpp:4671, 4701).",
      11: "Effect strength; in fixed-angle mode it is divided by the divisor from flagsWindow bit 7 (game_interpreter.cpp:4672, 4700-4708).",
      12: "Low nibble: 0 none, 1 multiply, 2 additive, 3 overlay; bit 4 flip X, bit 5 flip Y (game_interpreter.cpp:4687-4697).",
      13: "Low byte fixed-to-map; bits 8-11 message stretch; bit 12 draw frame (inverted), bit 13 gradient (inverted), bit 14 shadow (inverted), bit 15 bold, bit 16 border margin (inverted); bit 6 makes effectPower a variable and bit 7 makes parameter 21 the angle divisor (game_interpreter.cpp:4700-4724).",
      14: "Low byte enables the transparent colour; bits 8-15 letter spacing; bits 16-23 line spacing (game_interpreter.cpp:4734-4737).",
      15: "Map layer order, read directly (game_interpreter.cpp:4674).",
      16: "Battle layer order, read directly (game_interpreter.cpp:4675).",
      17: "Deletion/screen-effect flags stored unchanged in the window parameters (game_interpreter.cpp:4676).",
      18: "Window width from group 4; a negative value rejects the command (game_interpreter.cpp:4726-4732).",
      19: "Window height from group 4; a negative value rejects the command (game_interpreter.cpp:4727-4732).",
      20: "Font size in pixels, default 12 (1..255 in the 241028 editor); group 5 selects a variable instead, in which case the slot is a variable id (game_interpreter.cpp:4738).",
      21: "Second fixed-angle operand: used as the divisor for effectPower when effectMode is 3 and nibble 7 of flagsWindow selects constant mode; otherwise the slot is unused (game_interpreter.cpp:4701-4708).",
    },
  },
  3008: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:105",
    note: "Reads a picture position into variables; in pixel mode the same four slots are inputs instead of outputs (game_interpreter.cpp:4811-4962).",
    params: {
      0: "Four-bit groups: 0 picture id, 1-4 pixel x/y/width/height, 5 pixel destination variable; only group 0 matters outside pixel mode (game_interpreter.cpp:4816, 4875-4879).",
      1: "0 current position, 1 current position scaled by magnification, 2 finish position, 3 pixel extraction; anything else warns and does nothing (game_interpreter.cpp:4910-4927).",
      2: "Origin for stages 0-2: 0 centre with x/y/width/height, 1 x/y/width/height, 2 left/top/right/bottom (game_interpreter.cpp:4931-4950). In pixel mode this slot is the pixel flags instead (bit 0 apply effects, bit 1 ignore alpha), so it is inactive there (game_interpreter.cpp:4881-4883).",
      3: "Picture id from group 0; 0 or less is rejected (game_interpreter.cpp:4816-4820).",
      4: "Variable receiving x (stage 0-2); in pixel mode the slot is the pixel x input instead (game_interpreter.cpp:4826-4839, 4875-4879).",
      5: "Variable receiving y (stage 0-2); in pixel mode the slot is the pixel y input instead (game_interpreter.cpp:4826-4839, 4875-4879).",
      6: "Variable receiving width (stage 0-2); in pixel mode the slot is the pixel width input instead (game_interpreter.cpp:4826-4839, 4875-4879).",
      7: "Variable receiving height (stage 0-2); in pixel mode the slot is the pixel height input instead (game_interpreter.cpp:4826-4839, 4875-4879).",
      8: "First variable of the pixel array, one variable per pixel; only read in pixel mode (game_interpreter.cpp:4879, 4896-4901).",
    },
  },
  3009: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:106",
    note: "Installs a battle hook: the chosen common event runs at the hook point and receives the variable id where the hook stores its value (game_interpreter.cpp:718-733; game_interpreter_battle.h:69-75).",
    params: {
      0: "0 ATB increment, 1 damage popup, 2 targeting, 3 state infliction, 4 stat change (game_interpreter_battle.h:69-75).",
      1: "How the common event id is read: 0 constant, 1 variable, 2 variable-of-variable (game_interpreter_battle.cpp:724).",
      2: "Common event id, or the variable id selected by ceMode (game_interpreter_battle.cpp:724).",
      3: "First variable the hook passes to the common event (game_interpreter_battle.cpp:725-730).",
    },
  },
  3010: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:107",
    note: "Sets, adds to or subtracts from the ATB gauge of one battler or a whole group (game_interpreter_battle.cpp:735-820).",
    params: {
      0: "0 actor, 1 party member, 2 entire party, 3 troop member, 4 entire troop (game_interpreter_battle.cpp:788-817).",
      1: "0 constant, 1 variable, 2 variable-of-variable; the whole-group branches never use target_id (game_interpreter_battle.cpp:748, 788-817).",
      2: "Actor id (1-based), party index or 0-based enemy slot, or the variable id selected by targetMode (game_interpreter_battle.cpp:748, 788-817).",
      3: "0 set, 1 add, 2 subtract (game_interpreter_battle.cpp:772-785).",
      4: "0 numeric value, 1 percentage of the maximum gauge; anything else yields 0 (game_interpreter_battle.cpp:750-763).",
      5: "How the value below is read: 0 constant, 1 variable, 2 variable-of-variable (game_interpreter_battle.cpp:750-751).",
      6: "Gauge amount in constant mode; percentage mode scales it against GetMaxAtbGauge. The 241028 reference in this repository publishes no editor bound, so the slot stays a free int (game_interpreter_battle.cpp:750-763).",
    },
  },
  3011: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:108",
    note: "Removes the row feature from the command window and adds/removes individual party commands (game_interpreter_battle.cpp:822-856).",
    params: {
      0: "1 disables the battle command row feature (game_interpreter_battle.cpp:827-830).",
      1: "Bit 0 removes Fight, bit 1 removes Auto, bit 2 removes Escape, bit 3 adds Win, bit 4 adds Lose (game_interpreter_battle.cpp:832-847).",
    },
  },
  3012: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:109",
    note: "Reads battler data into consecutive variables. A single target supports four information kinds; a whole group only counts members (game_interpreter_battle.cpp:858-980).",
    params: {
      0: "0 actor, 1 party member, 2 entire party, 3 troop member, 4 entire troop (game_interpreter_battle.cpp:941-977).",
      1: "Single target: 0 stat modifiers, 1 states, 2 elements, 3 position/flags. Whole group: only 0 member count, 1 alive count, 2 can-act count (game_interpreter_battle.cpp:877-939).",
      2: "0 constant, 1 variable, 2 variable-of-variable; only meaningful for a single target (game_interpreter_battle.cpp:869, 941-977).",
      3: "Actor id (1-based), party index or 0-based enemy slot, or the variable id selected by targetMode (game_interpreter_battle.cpp:869, 941-977).",
      4: "First variable receiving the answer; states/elements/stat modifiers write several consecutive variables (game_interpreter_battle.cpp:881-920, 960-974).",
    },
  },
  3013: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:110",
    note: "Applies an operation to a run of variables; the three operands come from the mode bitfield and the operation list grew through 241028 (update.txt:172-176).",
    params: {
      0: "0 copy, 1 swap, 2 sort ascending, 3 sort descending, 4 shuffle, 5 enumerate, 6 add, 7 subtract, 8 multiply, 9 divide, 10 modulo, 11 OR, 12 AND, 13 XOR, 14 shift left, 15 shift right, 16 dereference, 17 sort ascending with a parallel array, 18 sort descending with a parallel array, 19 shuffle with a parallel array, 20 fill, 21 reverse, 22 copy from (game_interpreter.cpp:4981-5082).",
      1: "Four-bit groups: 0 targetA, 1 length, 2 targetB (game_interpreter.cpp:4970-4974).",
      2: "First variable of the array; less than 1 aborts the command (game_interpreter.cpp:4972, 4977-4979).",
      3: "Number of elements; 0 or less aborts the command (game_interpreter.cpp:4973, 4977-4979).",
      4: "Second array start, or the scalar for enumerate/fill, or the destination for copy (game_interpreter.cpp:4974-5078).",
    },
  },
  3014: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:111",
    note: "Writes keyboard (or joypad) state into variables; EasyRPG implements the keyboard paths and warns for joypad (game_interpreter.cpp:5089-5125).",
    params: {
      0: "0/1 keyboard list, 2 key code, 3/4 joypad list, 5 set joypad assignment; EasyRPG handles 0-2 and warns for 3-5 (game_interpreter.cpp:5099-5120).",
      1: "First variable receiving the key states (game_interpreter.cpp:5100, 5108, 5117).",
      2: "0 constant key code, 1 variable, 2 variable-of-variable; only read by operation 2 (game_interpreter.cpp:5110-5111).",
      3: "Virtual-key code, or a variable id when codeMode is nonzero; the 241028 reference in this repository publishes no closed list, so the slot stays a free int (game_interpreter.cpp:5111-5117).",
    },
  },
  3015: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:112",
    note: "Overwrites map tiles in a rectangle, with the rectangle fields taken from the mode bitfield (game_interpreter.cpp:5127-5166).",
    params: {
      0: "Four-bit groups: 0 tile id, 1 left, 2 top, 3 width, 4 height (game_interpreter.cpp:5136-5140).",
      1: "0 one tile id, 1 tile ids come from a variable array (game_interpreter.cpp:5133, 5151-5155).",
      2: "0 lower layer, 1 upper layer (game_interpreter.cpp:5134, 5157-5161).",
      3: "Tile id or start of the variable array (game_interpreter.cpp:5136, 5151-5155).",
      4: "Rectangle left edge (game_interpreter.cpp:5137).",
      5: "Rectangle top edge (game_interpreter.cpp:5138).",
      6: "Rectangle width (game_interpreter.cpp:5139).",
      7: "Rectangle height (game_interpreter.cpp:5140).",
      8: "0 lets the engine autotile the id, nonzero writes it unchanged (game_interpreter.cpp:5142, 5160).",
    },
  },
  3016: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:113",
    note: "Opens/closes the shared-save UI and copies switches or variables between the game and the shared block (game_interpreter.cpp:5168-5224).",
    params: {
      0: "0 open, 1 close, 2 save, 3 save and close, 4 global to local, 5 local to global (game_interpreter.cpp:5175-5187).",
      1: "Four-bit groups: 0 game-state start, 1 global start, 2 length; only the copy operations read it (game_interpreter.cpp:5192-5194).",
      2: "0 switches, 1 variables; any other value copies nothing (game_interpreter.cpp:5191, 5199-5216).",
      3: "First game switch/variable of the copy range (game_interpreter.cpp:5192-5216).",
      4: "First shared switch/variable of the copy range (game_interpreter.cpp:5192-5216).",
      5: "Number of switches/variables to copy (game_interpreter.cpp:5192-5216).",
    },
  },
  3017: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:114",
    note: "Moves a picture to another id, swaps two pictures or slides an id range, with the operands selected by the mode bitfield (game_interpreter.cpp:5226-5326).",
    params: {
      0: "0 move, 1 swap, 2 slide; anything else warns and does nothing (game_interpreter.cpp:5283-5285).",
      1: "Four-bit groups: 0 first picture, 1 size, 2 second picture or distance (game_interpreter.cpp:5256-5258).",
      2: "Picture id (or variable id) of the source picture (game_interpreter.cpp:5256-5258).",
      3: "Number of pictures moved in slide mode; 0 or less aborts (game_interpreter.cpp:5262-5264).",
      4: "Destination picture id in move/swap mode, or distance in slide mode (game_interpreter.cpp:5256-5258).",
      5: "1 downgrades invalid-picture warnings to debug output; only present in the 6-slot form (game_interpreter.cpp:5260, 5273-5277).",
    },
  },
  3018: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:115",
    note: "Changes an engine option. The 241028 changelog added the window face size option (update.txt:181-182), which is option type 7 below.",
    params: {
      0: "0 constant, 1 variable, 2 variable-of-variable (game_interpreter.cpp:5337-5417).",
      1: "0 run when inactive, 1 FatalMix, 2 picture limit, 3 frame skip, 4 mouse message processing, 5 battle origin, 6 battle animation limit, 7 window face size (game_interpreter.cpp:5335-5427).",
      2: "Meaning depends on optionType; the animation-limit case reads nothing (game_interpreter.cpp:5337-5417).",
      3: "For FatalMix: bits 0-1 test play (0 keep, 1 off, 2 on), bit 4 fast-forward text. For window face size: the face height, read as a plain value (game_interpreter.cpp:5344-5347, 5415-5417).",
    },
  },
  3019: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:116",
    note: "Builds another event command from packed slots and executes it. Processing mode 2 is not implemented by Maniacs; constant/variable modes take the arguments from a variable range, inline mode takes them from parameters 5 onward (game_interpreter.cpp:5935-6046).",
    params: {
      0: "Four-bit groups: 0 command code mode, 1 processing mode (0/1 variables, 3 inline, 4 expression), 2 argument-count mode (game_interpreter.cpp:5952-5966).",
      1: "Called command code, or the variable id holding it (game_interpreter.cpp:5952).",
      2: "First variable of the argument range in constant/variable mode, or the first parameter holding the packed value modes in inline mode; unused in expression mode (game_interpreter.cpp:5965, 5975, 5991).",
      3: "Number of arguments, or the variable id holding it in constant/variable mode; unused in expression mode (game_interpreter.cpp:5966, 5976, 5991).",
      4: "String variable id, or literal payload, for the called command (game_interpreter.cpp:5954).",
    },
  },
  3020: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:117",
    note: "String-variable operations. The mode bitfield says how the target and each argument are addressed; the operation and sub-operation are packed into parameter 3, and the fourth argument exists only for regex match (game_interpreter.cpp:5431-5723).",
    params: {
      0: "Four-bit groups: 0 target string mode (t[x], t[x..y], t[v[x]], t[v[x]..v[y]]), 1-4 the addressing mode of arguments 1-4 (game_interpreter.cpp:5435-5445, 5460-5487).",
      1: "First string id, or variable id, selected by group 0 (game_interpreter.cpp:5461-5462).",
      2: "Second string id for range operations (group 0 selects t[x..y]) (game_interpreter.cpp:5449, 5462).",
      3: "Byte 0 operation (0 assign, 1 concatenate, 2 to number, 3 length, 4 find, 5 split, 7 write file, 8 pop line, 9 regex find, 10 regex match); byte 1 sub-operation (3 names, 4 description, 6 concatenate, 7 insert, 8 replace, 9 substring, 10 join, 12 read file, 13 remove, 14 replace all); byte 2 flags (bit 1 hex, bit 2 extract, bit 3 first only) (game_interpreter.cpp:5464-5470, 5497-5717).",
      4: "First operand; how it is read is group 1 of modeBitfield (game_interpreter.cpp:5472-5487).",
      5: "Second operand; unused by length/pop-line/to-number (game_interpreter.cpp:5497-5717).",
      6: "Third operand; unused by the two-operand sub-operations (game_interpreter.cpp:5497-5717).",
      7: "Fourth operand, only for regex match (game_interpreter.cpp:5478-5480, 5702).",
    },
  },
  3021: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:118",
    note: "Reads map, interpreter, graphic or BGM information into variables; the information type selects which of the six argument slots are read (game_interpreter.cpp:4259-4474). The 241028 changelog added screen shake and current BGM (update.txt:184-186).",
    params: {
      0: "Packing for the information-specific arguments: groups 0-3 address tile/pixel x/y/width/height, group 2 also selects the interpreter stack depth (game_interpreter.cpp:4278-4281, 4299-4302, 4322).",
      1: "0 map size, 1 tile info, 2 window size, 3 pixel info, 4 interpreter state, 5 tileset id, 6 face graphic, 7 body graphic, 8 screen position, 9 screen shake, 10 current BGM (game_interpreter.cpp:4267-4468).",
      2: "Destination variable for most types; for tile/pixel info it is the layer or pixel flags instead (game_interpreter.cpp:4265, 4275, 4306).",
      3: "Tile/pixel x, face/sprite index output variable, or BGM fade-in variable (game_interpreter.cpp:4278, 4299, 4351, 4365, 4463).",
      4: "Tile/pixel y or interpreter stack depth, or the message/event selector for graphic info (game_interpreter.cpp:4279, 4300, 4322, 4348, 4380).",
      5: "Tile/pixel width, actor/event id, or the static/dynamic graphic flag (game_interpreter.cpp:4280, 4301, 4354, 4374).",
      6: "Tile/pixel height, or the static/dynamic graphic flag (game_interpreter.cpp:4281, 4302, 4362, 4384).",
      7: "Destination variable of the tile/pixel array (game_interpreter.cpp:4273, 4303).",
    },
  },
  3025: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:119",
    note: "Writes pixel data from variables into a picture or string window, using the packed rectangle in the mode bitfield (game_interpreter.cpp:5725-5811).",
    params: {
      0: "Four-bit groups: 0 picture id, 1 x, 2 y, 3 width, 4 height, 5 first variable (game_interpreter.cpp:5730, 5783-5788).",
      1: "Picture id from group 0; 0 or less is rejected (game_interpreter.cpp:5730-5734).",
      2: "Destination x offset from group 1 (game_interpreter.cpp:5784).",
      3: "Destination y offset from group 2 (game_interpreter.cpp:5785).",
      4: "Pixel block width from group 3; the editor leaves the slot unset unless pixel editing is selected, while the interpreter reads it unconditionally (game_interpreter.cpp:5786).",
      5: "Pixel block height from group 4; the editor leaves the slot unset unless pixel editing is selected, while the interpreter reads it unconditionally (game_interpreter.cpp:5787).",
      6: "First variable of the pixel array from group 5; the editor leaves the slot unset unless pixel editing is selected (game_interpreter.cpp:5788).",
      7: "Bit 0 writes opaquely (OP_SRC), bit 1 skips transparent pixels (OP_OVER); with neither flag the area is cleared first (game_interpreter.cpp:5790-5796).",
    },
  },
  3026: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:120",
    note: "Saves the screen or a picture to a PNG file; the filename is read from com.string or a string variable selected by the packing bits (game_interpreter.cpp:5813-5930).",
    params: {
      0: "Four-bit groups: 0 picture id mode (0 constant, 1 variable, 2 indirect), 1 filename mode (0 literal, 1 string variable) (game_interpreter.cpp:5824-5826, 5837, 5860).",
      1: "0 capture the screen, 1 capture a picture; anything else warns (game_interpreter.cpp:5827, 5835, 5854-5909).",
      2: "Picture id to capture (mode from group 0); 0 or less warns (game_interpreter.cpp:5860-5865).",
      3: "String variable id holding the filename, or unused for a literal filename (game_interpreter.cpp:5837).",
      4: "Bit 0 dynamic/static, bit 1 opaque output (game_interpreter.cpp:5830-5832, 5845-5847).",
    },
  },
  3027: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:121",
    note: "Not modelled: EasyRPG has no Maniac_AddMoveRoute handler (the CmdSetup table ends at 3026, game_interpreter.cpp:791-828). The slot list is taken from the 241028 reference; the move-route arguments are variadic and are not represented exactly.",
    params: {
      0: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      1: "Not modelled; the action list is variadic (game_interpreter.cpp:791-828 has no handler).",
      2: "Not modelled; one or more parameters follow the action type (game_interpreter.cpp:791-828 has no handler).",
    },
  },
  3028: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:122",
    note: "Not modelled: EasyRPG has no Maniac_EditTile handler (the CmdSetup table ends at 3026, game_interpreter.cpp:791-828). The slot list is taken from the 241028 reference.",
    params: {
      0: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      1: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      2: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      3: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      4: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      5: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      6: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      7: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      8: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      9: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      10: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      11: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
    },
  },
  3029: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:123",
    note: "New in 241028 (update.txt:191-192). Not modelled: EasyRPG has no Maniac_ControlMessage handler (the CmdSetup table ends at 3026, game_interpreter.cpp:791-828); the slot list is taken from the 241028 reference.",
    params: {
      0: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      1: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      2: "Common event id; not modelled (game_interpreter.cpp:791-828 has no handler).",
      3: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      4: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      5: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      6: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      7: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      8: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
    },
  },
  3030: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:124",
    note: "New in 241028 (update.txt:197-198). Runs a script line; the source text is in com.string. Not modelled: EasyRPG has no Maniac_Script handler (the CmdSetup table ends at 3026, game_interpreter.cpp:791-828).",
    params: {
      0: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      1: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      2: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      3: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      4: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      5: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      6: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
    },
  },
  3031: {
    manual: "testbed/refs/maniacs/command_code.txt:135",
    note: "Continuation line of the 3030 script command; it has no parameters of its own (update.txt:197-198). Not modelled: EasyRPG has no Maniac_Script handler (game_interpreter.cpp:791-828).",
  },
  3032: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:125",
    note: "New in 241028 (update.txt:194-195). Not modelled: EasyRPG has no Maniac_ZoomScreen handler (the CmdSetup table ends at 3026, game_interpreter.cpp:791-828); the slot list is taken from the 241028 reference.",
    params: {
      0: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      1: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      2: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      3: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      4: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      5: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      6: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
    },
  },
  3033: {
    manual: "testbed/refs/maniacs/Common/command_list.txt:126",
    note: "New in 241028 (update.txt:200-201). Not modelled: EasyRPG has no Maniac_Console handler (the CmdSetup table ends at 3026, game_interpreter.cpp:791-828); the slot list is taken from the 241028 reference.",
    params: {
      0: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      1: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      2: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      3: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
      4: "Not modelled (game_interpreter.cpp:791-828 has no handler).",
    },
  },
  5001: {
    manual: "testbed/out/manual2003/openloadmenu.htm:90-95",
    note: "Opens the load screen; the handler requests Scene_Load and advances the command index (game_interpreter_map.cpp:243, 857-872)",
  },
  5002: {
    manual: "testbed/out/manual2003/exitgame.htm:90-95",
    note: "Ends the game; the handler waits for the message to close and then requests AsyncOp::MakeExitGame (game_interpreter.cpp:786, 4207-4218)",
  },
  5003: {
    manual: "testbed/out/manual2003/toggleatbwaitmode.htm:90-96",
    note: "The manual titles this \"Toggle ATB Wait Mode\": it flips the battle Wait ON/OFF state (game_interpreter_map.cpp:245, 874-881 ToggleAtbMode)",
  },
  5004: {
    manual: "testbed/out/manual2003/togglefullscreenmode.htm:90-96",
    note: "Switches between windowed and fullscreen; the handler does nothing when the platform hides or locks fullscreen (game_interpreter.cpp:788, 4220-4233)",
  },
  5005: {
    manual: "testbed/out/manual2003/openvideooptions.htm:90-96",
    note: "Opens the video options; the handler requests Scene_Settings and waits for a message or another scene to finish (game_interpreter.cpp:790, 4235-4257)",
  },
  10110: {
    manual: "testbed/out/manual2003/showtext.htm:90-97",
    params: {
      0: "first line in com.string; 20110 continuation commands add the remaining lines (CommandsGI_0.scm:42-56; EasyRPG game_interpreter.cpp:937-953). The command has no numeric parameters, and 2k and 2k3 use the same shape.",
    },
  },
  10120: {
    manual: "testbed/out/manual2003/displaytextsettings.htm:97-145",
    params: {
      0: "Normal (0) / Transparent (1), displaytextsettings.htm:97-107; R48 CommandsGI_0.scm:99. EasyRPG tests != 0 (game_interpreter.cpp:992), so values above 1 behave like Transparent.",
      1: "Top (0) / Centre (1) / Bottom (2), displaytextsettings.htm:113-129; R48 SchemaScripting.scm:12. EasyRPG game_message.cpp:65-79 falls through to Bottom for any other value.",
      2: "0 keeps the window fixed; non-zero lets it move to avoid the player, displaytextsettings.htm:135-141; R48 CommandsGI_0.scm:101; EasyRPG game_interpreter.cpp:994 reads == 0 as fixed.",
      3: "0 stops other events during a wait; non-zero lets them move, displaytextsettings.htm:143-146; R48 CommandsGI_0.scm:102; EasyRPG game_interpreter.cpp:995 reads != 0 as enabled.",
    },
  },
  10130: {
    manual: "testbed/out/manual2003/changefaceset.htm:93-101",
    params: {
      0: "index within the faceset named in com.string, changefaceset.htm:97; R48 CommandsGI_0.scm:109; EasyRPG game_interpreter.cpp:1009.",
      1: "left (0) / right (1), changefaceset.htm:98; R48 CommandsGI_0.scm:110. EasyRPG game_interpreter.cpp:1010 treats any non-zero value as right.",
      2: "horizontal flip, changefaceset.htm:98; R48 CommandsGI_0.scm:111; EasyRPG game_interpreter.cpp:1011 reads != 0.",
    },
  },
  10140: {
    manual: "testbed/out/manual2003/showchoices.htm:101-121",
    params: {
      0: "0 disallow, 1-4 choose Option n, 5 branch, showchoices.htm:101-121; R48 CommandsGI_0.scm:64 and SchemaScripting.scm:56; EasyRPG game_interpreter.cpp:1045 stores it and window_message.cpp:837-839 turns 1-5 into choice result 0-4.",
    },
  },
  10150: {
    manual: "testbed/out/manual2003/inputnumber.htm:92-96",
    params: {
      0: "1-6 digits, inputnumber.htm:96; R48 CommandsGI_0.scm:92. The 2000 manual only gives the stored value range 0..999999 (manual/utf8/ecmd01/05.htm:14), so the 2k digit count is left open rather than guessed. EasyRPG accepts any positive count (window_numberinput.cpp:99-107).",
      1: "variable that receives the entered value, inputnumber.htm:96; R48 CommandsGI_0.scm:93.",
    },
  },
  10210: {
    manual: "testbed/out/manual2003/controlswitches.htm:97-141",
    params: {
      0: "single switch (0), batch range (1), switch id read from a variable (2); R48 SchemaScripting.scm:9 `(e control_switches_type 0 single 1 range 2 indirect)`, manual controlswitches.htm:100-116. Values other than 0..2 return before the operation switch and leave every switch alone (game_interpreter.cpp:1086-1098).",
      1: "switch id for single, first switch of the batch for 1, or the variable id that holds the switch id for 2.",
      2: "last switch of the batch; only the batch variant writes this slot (R48 CommandsGI_0.scm:114-125 declares `rangeLast` under type 1 only).",
      3: "turn ON (0), turn OFF (1), toggle (2); R48 SchemaScripting.scm:10 `(e control_switches_change_mode 0 on 1 off 2 toggle)`, manual controlswitches.htm:124-138. Any other value reaches an empty operation switch and is a debug no-op (game_interpreter.cpp:1100-1119).",
    },
  },
  10220: {
    manual: "testbed/out/manual2003/controlvariables.htm:98-220",
    params: {
      0: "single variable (0), batch range (1), variable id read from a variable (2), and in Maniacs an indirect batch (3) or an expression string (4); manual controlvariables.htm:100-114, R48 SchemaScriptingMonolith.scm:28 (0..2), game_interpreter_shared.cpp:39-85 (3 and 4 only with the Maniacs patch, otherwise a warning and a no-op at game_interpreter.cpp:1346-1349). Unknown modes silently operate on variable 0.",
      1: "target variable for single, first variable of a batch, or the pointer variable for indirect modes.",
      2: "last variable of a batch; only the batch variants write it (R48 SchemaScriptingMonolith.scm:40-42).",
      3: "set (0), add (1), subtract (2), multiply (3), divide (4), modulus (5); R48 SchemaScriptingMonolith.scm:29 and manual controlvariables.htm:124-156. Maniacs adds bit-or/and/xor and shifts (6..10, game_interpreter.cpp:1379-1393); without the patch 6 and above warn and return (game_interpreter.cpp:1353-1356).",
      4: "constant (0), variable (1), variable id held in a variable (2), random range (3), item (4), actor (5), character or this event (6), game info (7), enemy (8); R48 SchemaScriptingMonolith.scm:30, manual controlvariables.htm:165-218. Maniacs adds party member (9) through expression (25) (game_interpreter.cpp:1133-1336). 2k is deliberately unconstrained: the 2000 manual lists only 0..7 (testbed/out/manual/utf8/ecmd01/07.htm:32-48), but R48's 2k base and EasyRPG accept 8 too.",
      5: "the value, variable id, item/actor/character/enemy id, game-info property (operand 7 reads this slot as the property, game_interpreter.cpp:1187), or the first Maniacs argument.",
      6: "second operand slot: random high bound (3), property for item amount/equipped (0..1), actor stat (0..14, Maniacs 15 id/16 ATB/17 next experience), character location (0..5, Maniacs 6 this event id), enemy stat (0..7, Maniacs 8..9), party-member stat (the same actor properties), or the Maniacs switch mode (0 switch id, 1 variable holds it). R48 SchemaScriptingMonolith.scm:81-138; game_interpreter.cpp:1146-1205; properties in game_interpreter_control_variables.cpp:62-153,155-214,304-359. Constant/variable/indirect/game-info operands leave the slot uninitialized (R48 declares `]7` only for the random, item, actor, character and enemy variants).",
      7: "Maniacs value-vs-variable bits for the two numeric operands (game_interpreter.cpp:1150-1152,1161-1162,1170-1171,1179-1180,1191-1192,1201-1202); the 2k/2k3 editor never writes slot 7.",
    },
  },
  10230: {
    manual: "testbed/out/manual2003/controltimer.htm:96-150",
    params: {
      0: "set remaining time (0), start (1), stop (2); R48 SchemaScriptingMonolith.scm:326 `(e timer_operation_type 0 setTime 1 setFlagsAndStart 2 stop)`, manual controltimer.htm:99-114. Anything else makes the handler return false, which stops the event (game_interpreter.cpp:1638-1653).",
      1: "constant seconds (0) or seconds read from a variable (1); only Set Time offers an operand (manual controltimer.htm:119-131, R48 SchemaScriptingMonolith.scm:339-340).",
      2: "time in seconds for Set Time; dead for start and stop.",
      3: "show the timer on screen; only Start reads it (manual controltimer.htm:136-142, game_interpreter.cpp:1645).",
      4: "keep counting in battle; only Start reads it (manual controltimer.htm:143-147, game_interpreter.cpp:1646).",
      5: "Timer 1 (0) or Timer 2 (1); 2k3 only, appended after the operation parameters (R48 SchemaScriptingMonolith.scm:334 `]?6`, game_interpreter.cpp:1631-1633). The 2000 timer page has one unnamed timer (testbed/out/manual/utf8/ecmd01/08.htm:14-30).",
    },
  },
  10310: {
    manual: "testbed/out/manual2003/changegold.htm:6-22",
    params: {
      0: "Increase Money (0) / Decrease Money (1) - changegold.htm:9-13; OperateValue negates the value only for 1 (game_interpreter.cpp:1563-1569)",
      1: "Constant (0) / Variable (1) - changegold.htm:14-19; read as ValueOrVariable (game_interpreter.cpp:1560-1564)",
      2: "money amount 1..999999, or the variable id when operandType is 1",
    },
  },
  10320: {
    manual: "testbed/out/manual2003/changeitems.htm:90-149",
    params: {
      0: "0 add, 1 remove (changeitems.htm:97-109; R48 CommandsGI_0.scm:152-153); the interpreter ignores an amount with a sign opposite to this operation (game_interpreter.cpp:1680-1692)",
      1: "0 fixed item, 1 item id read from a variable (changeitems.htm:113-125; R48 CommandsGI_0.scm:154-156)",
      2: "item id when itemMode is 0, variable id when it is 1 (changeitems.htm:113-125; game_interpreter.cpp:1694-1703)",
      3: "0 fixed amount, 1 amount read from a variable (changeitems.htm:131-143; R48 CommandsGI_0.scm:157-159)",
      4: "fixed amount: 2k editor range 0..99 (testbed/out/manual/utf8/ecmd01/10.htm:14-18), 2k3 range 1..9999 (changeitems.htm:131-143); otherwise this is a variable id (game_interpreter.cpp:1674-1678)",
    },
  },
  10330: {
    manual: "testbed/out/manual2003/changepartymember.htm:90-132",
    params: {
      0: "0 add actor, 1 remove actor (changepartymember.htm:97-107; R48 CommandsGI_0.scm:164-168; game_interpreter.cpp:1720-1727)",
      1: "0 fixed actor, 1 actor id read from a variable (changepartymember.htm:113-125; testbed/out/manual/utf8/ecmd01/11.htm:14-16; game_interpreter.cpp:1711-1713)",
      2: "actor id when actorMode is 0, variable id when it is 1 (changepartymember.htm:113-125; game_interpreter.cpp:1711-1717)",
    },
  },
  10410: {
    manual: "testbed/out/manual2003/changeexp.htm:90-154",
    params: {
      1: "0 increase, 1 decrease (changeexp.htm:123-131); OperateValue negates only 1, so any other value still increases by the operand (game_interpreter.cpp:1563-1571)",
      3: "experience amount for valueMode 0 (editor range 1~9999999 in 2k3, 1~999999 in 2k; R48 int_default_100), otherwise the variable/switch id; the result is clamped to 0..MaxExpValue (game_actor.cpp:728-734)",
      4: "show the level-up message (changeexp.htm:154); the interpreter treats any nonzero value as enabled (game_interpreter.cpp:1744)",
    },
  },
  10420: {
    manual: "testbed/out/manual2003/changelevel.htm:90-154",
    params: {
      1: "0 increase, 1 decrease (changelevel.htm:121-133; R48 CommandsGI_0.scm:195-200; game_interpreter.cpp:1780-1791)",
      2: "0 fixed amount, 1 amount read from a variable (changelevel.htm:137-149; R48 CommandsGI_0.scm:196-198)",
      3: "fixed amount: 2k editor range 0..49 (testbed/out/manual/utf8/ecmd01/13.htm:22-26), 2k3 range 1..98 (changelevel.htm:137-149); otherwise this is a variable id (game_interpreter.cpp:1780-1784)",
      4: "show the level-up message (changelevel.htm:154; R48 CommandsGI_0.scm:200; game_interpreter.cpp:1773-1778, 1790-1800)",
    },
  },
  10430: {
    manual: "testbed/out/manual2003/changeparameters.htm:90-155",
    params: {
      1: "0 increase, 1 decrease (changeparameters.htm:121-133; R48 CommandsGI_0.scm:211; game_interpreter.cpp:1805-1809)",
      2: "0 max HP, 1 max MP/SP, 2 attack, 3 defense, 4 spirit, 5 agility (changeparameters.htm:137; testbed/out/manual/utf8/ecmd01/14.htm:22-26; R48 SchemaScripting.scm:16; game_interpreter.cpp:1811-1837)",
      3: "0 fixed amount, 1 amount read from a variable (changeparameters.htm:137-149; R48 CommandsGI_0.scm:213-215)",
      4: "fixed amount: 2k editor range 0..999 (testbed/out/manual/utf8/ecmd01/14.htm:22-26), 2k3 range 1..98 (changeparameters.htm:137-148); otherwise this is a variable id (game_interpreter.cpp:1805-1809)",
    },
  },
  10440: {
    manual: "testbed/out/manual2003/changeskills.htm:90-149",
    params: {
      1: "0 learn, 1 forget (changeskills.htm:121-131; R48 CommandsGI_0.scm:226; game_interpreter.cpp:1844-1853)",
      2: "0 fixed skill, 1 skill id read from a variable (changeskills.htm:137-149; R48 CommandsGI_0.scm:227-229)",
      3: "skill id when skillMode is 0, variable id when it is 1 (changeskills.htm:137-149; game_interpreter.cpp:1846)",
    },
  },
  10450: {
    manual: "testbed/out/manual2003/changeequipment.htm:90-198",
    params: {
      1: "0 equip an item, 1 remove equipment (changeequipment.htm:121-131; game_interpreter.cpp:1864-1892)",
      2: "when operation is 0, 0 fixed item / 1 item from a variable; when it is 1, values 0..4 remove weapon/shield/armor/head/accessory and 5 removes all (changeequipment.htm:157-193; testbed/out/manual/utf8/ecmd01/16.htm:22-30; game_interpreter.cpp:1886-1897). R48 models only the five body slots as its enum (SchemaScriptingMonolith.scm:459-478), so this branch-dependent slot is left as int.",
      3: "item id when operation is 0 and itemModeOrSlot is 0, variable id when it is 1; ignored when removing equipment (changeequipment.htm:138-153; game_interpreter.cpp:1864-1870)",
    },
  },
  10460: {
    manual: "testbed/out/manual2003/changehp.htm:90-159",
    params: {
      1: "0 increase/recover, 1 decrease (changehp.htm:127-135); the interpreter negates the operand for any nonzero value (game_interpreter.cpp:1925-1931)",
      3: "HP amount for valueMode 0 (editor range 1~9999 in 2k3, 1~999 in 2k; R48 int_default_100), otherwise the variable/switch id; stored HP is clamped to 0..MaxHp and the change is skipped for an actor who is already dead (game_actor.cpp:1115-1118, game_battler.cpp:480-496)",
      4: "allow the decrease to defeat the actor (changehp.htm:159); when 0 a lethal amount leaves 1 HP, and the flag only matters when the change is a decrease (game_interpreter.cpp:1928-1934, game_battler.cpp:486-488)",
    },
  },
  10470: {
    manual: "testbed/out/manual2003/changemp.htm:90-149",
    params: {
      1: "0 increase/recover MP, 1 decrease MP (changemp.htm:121-131; changehp.htm:125-135; game_interpreter.cpp:1950-1955)",
      2: "0 fixed amount, 1 amount read from a variable (changemp.htm:137-149)",
      3: "fixed MP amount: 2k editor range 0..999 (testbed/out/manual/utf8/ecmd01/18.htm:22-24), 2k3 range 1..9999 (changemp.htm:137-149); otherwise this is a variable id. RPG2003 calls MP “SP” internally (R48 CommandsGI_0.scm:254-266; game_interpreter.cpp:1950-1962).",
    },
  },
  10480: {
    manual: "testbed/out/manual2003/changestate.htm:90-138",
    params: {
      1: "0 add the state, 1 remove it (changestate.htm:123-131); the interpreter removes for any nonzero value (game_interpreter.cpp:1969)",
      2: "state id (R48 `(p state state_id)`, CommandsGI_0.scm:278); adding applies even battle-only states, and outside battle removing also drops battle states that equipment would otherwise keep (game_interpreter.cpp:1972-1980, game_battler.cpp:419-429); an invalid id is skipped (state.cpp:26-31, 63-68)",
    },
  },
  10490: {
    manual: "testbed/out/manual2003/recoverall.htm:90-115",
  },
  10500: {
    manual: "E:/.REFERENCE/R48-Editor/app/src/main/resources/assets/R2K/CommandsGI_0.scm:289-303",
    note: "Simulates an attack outside battle: damage = atk - (target DEF * defMod) / 400 - (target SPI * spiMod) / 800, varied by variance, applied as HP loss, optionally stored in a variable (CommandsGI_0.scm:291; game_interpreter.cpp:2010-2023). No manual page exists (the 2000 and 2003 extractions both lack it), so the manual field cites R48.",
    params: {
      0: "0 entire party, 1 the actor in actorId, 2 the actor whose id is in the variable in actorId (R48 SchemaScripting.scm:14; game_interpreter.cpp:2009).",
      1: "Actor id for targetMode 1, variable id for 2; ignored for 0 (R48 CommandsGI_0.scm:293-296).",
      2: "Attack value before the defense terms; the result is clamped to 0 (CommandsGI_0.scm:298; game_interpreter.cpp:2004, 2010-2013).",
      3: "Weight of the target DEF: damage -= target DEF * defMod / 400 (CommandsGI_0.scm:299; game_interpreter.cpp:2011).",
      4: "Weight of the target SPI: damage -= target SPI * spiMod / 800 (CommandsGI_0.scm:300; game_interpreter.cpp:2012).",
      5: "Variance percentage: the result is varied by up to (variance * 5) / 100 in either direction (CommandsGI_0.scm:291, 301; game_interpreter.cpp:2014).",
      6: "When nonzero, write the damage to variableId (CommandsGI_0.scm:302; game_interpreter.cpp:2019).",
      7: "Variable that receives the damage; not read unless storeToVariable is nonzero (CommandsGI_0.scm:303; game_interpreter.cpp:2019-2023).",
    },
  },
  10610: {
    manual: "testbed/out/manual2003/changeactorname.htm:90-97",
    params: {
      0: "actor whose name changes (game_interpreter.cpp:2194-2195); the new name is the command string, maximum 12 characters in the editor (changeactorname.htm:97), and setting the database name again clears the override (game_actor.h:995-999). Maniacs can indirect the id through parameter 1 bit 0 and take the name from a string variable named by parameter 2 (game_interpreter_shared.cpp:136-151, 167-180)",
    },
  },
  10620: {
    manual: "testbed/out/manual2003/changeactornickname.htm:90-97",
    params: {
      0: "actor whose title changes (game_interpreter.cpp:2207-2208); the new title is the command string, maximum 12 characters in the editor (changeactornickname.htm:97), and setting the database title again clears the override (game_actor.h:1011-1015). Maniacs can indirect the id through parameter 1 bit 0 and take the title from a string variable named by parameter 2 (game_interpreter_shared.cpp:136-151, 167-180)",
    },
  },
  10630: {
    manual: "testbed/out/manual2003/changeactorgraphic.htm:90-100",
    params: {
      0: "actor whose sprite changes (game_interpreter.cpp:2220-2221); the charset file name is the command string (R48 `(p graphic f_charset_name)`), the cell is characterIndex",
      1: "cell in the charset, 0-7 (4 columns x 2 rows); setting the file, cell and transparency back to the database values clears the override instead, and EasyRPG stores the index without range checking (game_actor.cpp:845-856). Maniacs can indirect it through parameter 3 (game_interpreter.cpp:2229)",
      2: "partially transparent on the map (changeactorgraphic.htm:100); any nonzero value enables it (game_interpreter.cpp:2230)",
    },
  },
  10640: {
    manual: "testbed/out/manual2003/changeactorfaceset.htm:90-100",
    params: {
      0: "actor whose face changes (game_interpreter.cpp:2238-2239); the faceset file name is the command string (R48 `(p faceset f_faceset_name)`), the cell is faceIndex",
      1: "cell in the faceset, 0-15 (4 x 4); setting the file and cell back to the database values clears the override instead, and EasyRPG stores the index without range checking (game_actor.cpp:296-304). Maniacs can indirect it through parameter 2 (game_interpreter.cpp:2247)",
    },
  },
  10650: {
    manual: "testbed/out/manual2003/changevehiclegraphic.htm:90-99",
    params: {
      0: "0 boat, 1 ship, 2 airship (changevehiclegraphic.htm:97; R48 SchemaScripting.scm:18; game_interpreter.cpp:2251-2258)",
      1: "selected cell in the vehicle charset; filename is com.string, not a parameter (changevehiclegraphic.htm:97-99; R48 CommandsGI_0.scm:378-381; game_interpreter.cpp:2260-2264)",
    },
  },
  10660: {
    manual: "testbed/out/manual2003/changesystembgm.htm:90-123",
    params: {
      0: "0 battle, 1 victory, 2 inn, 3 boat, 4 ship, 5 airship, 6 game over (changesystembgm.htm:97; R48 SchemaScripting.scm:25; game_interpreter.cpp:2271-2279)",
      1: "fade-in duration, at most 10 seconds (changesystembgm.htm:103-105; R48 SchemaScriptingSBGM.scm:55-62; game_interpreter.cpp:2273-2276); the serialized unit is not stated by the manual",
      2: "volume 0..100% (changesystembgm.htm:109-111; R48 SchemaScriptingSBGM.scm:60; game_interpreter.cpp:2275)",
      3: "tempo 50..150% (changesystembgm.htm:115-117; R48 SchemaScriptingSBGM.scm:61; game_interpreter.cpp:2276)",
      4: "stereo balance; the manual defines the effect but no numeric bounds (changesystembgm.htm:121-123; R48 SchemaScriptingSBGM.scm:62; game_interpreter.cpp:2277)",
    },
  },
  10670: {
    manual: "testbed/out/manual2003/changesystemse.htm:90-117",
    params: {
      0: "0 cursor, 1 act, 2 cancel, 3 buzzer, 4 battle, 5 escape, 6 enemy attack, 7 enemy hurt, 8 actor hurt, 9 dodge, 10 enemy death, 11 item (changesystemse.htm:97; R48 SchemaScripting.scm:26; game_interpreter.cpp:2283-2292)",
      1: "volume 0..100% (changesystemse.htm:103-105; R48 SchemaScriptingSBGM.scm:32; game_interpreter.cpp:2288)",
      2: "tempo 50..150% (changesystemse.htm:109-111; R48 SchemaScriptingSBGM.scm:33; game_interpreter.cpp:2289)",
      3: "stereo balance; the manual defines the effect but no numeric bounds (changesystemse.htm:115-117; R48 SchemaScriptingSBGM.scm:34; game_interpreter.cpp:2290)",
    },
  },
  10680: {
    manual: "testbed/out/manual2003/changesystemgraphic.htm:90-97",
    params: {
      0: "0 stretch, 1 tile (changesystemgraphic.htm:97; R48 CommandsGI_0.scm:407; game_interpreter.cpp:2296-2301)",
      1: "0 RPG2000, 1 RPG2000G (R48 internal names msGothic/msMincho; changesystemgraphic.htm:97; R48 SchemaScripting.scm:27; game_interpreter.cpp:2300-2301)",
    },
  },
  10690: {
    manual: "testbed/out/manual2003/changescreentransition.htm:90-97",
    params: {
      0: "0 map-change pre, 1 map-change post, 2 enter-battle pre, 3 enter-battle post, 4 leave-battle pre, 5 leave-battle post (changescreentransition.htm:93, 97; R48 SchemaScripting.scm:29; game_interpreter.cpp:2306-2307)",
      1: "0 default, 1 fade, 2 blocks, 3-19 named transitions, 20 null, 21 none (changescreentransition.htm:97; R48 SchemaScripting.scm:31; game_interpreter.cpp:2306-2307)",
    },
  },
  10710: {
    manual: "testbed/out/manual2003/enemyencounter.htm:90-101",
    note: "The battle background name is stored in com.string when battleType is 1. EasyRPG pads 2k3 commands to 10 parameters but reads only parameters[0..8]; no semantics for parameters[9] were confirmed for RPG_RT or Maniacs (game_interpreter_map.cpp:190-195, 297-334; R48 SchemaScriptingMonolith.scm:622-654).",
    params: {
      0: "0 literal troopId, 1 troopId is a variable id (R48 SchemaScriptingMonolith.scm:626-634; game_interpreter_map.cpp:297).",
      1: "Literal troop database id, or the variable holding it when troopMode is 1. An invalid troop id warns and skips to the victory branch (R48 SchemaScriptingMonolith.scm:631-634; game_interpreter_map.cpp:297-303).",
      2: "0 map background, 1 named background from com.string, 2 terrain background (R48 SchemaScriptingMonolith.scm:617, 642-654; game_interpreter_map.cpp:305-318).",
      3: "0 disallow escape, 1 end event processing, 2 run the custom escape handler (R48 SchemaScriptingMonolith.scm:619; game_interpreter_map.cpp:322-330).",
      4: "0 game over, 1 run the custom defeat handler (R48 SchemaScriptingMonolith.scm:620; game_interpreter_map.cpp:323, 350-354).",
      5: "Player attacks first (R48 SchemaScriptingMonolith.scm:640; game_interpreter_map.cpp:330).",
      6: "2k3 battle condition: 0 normal, 1 initiative, 2 surround, 3 back attack, 4 pincer; absent from 2k layout (R48 SchemaScriptingMonolith.scm:618, 641; game_interpreter_map.cpp:332-334).",
      7: "Formation field used only for battleType 1; R48 declares it as an integer, and the handler reads parameters[7] only for that mode (R48 SchemaScriptingMonolith.scm:647-650; game_interpreter_map.cpp:309-315).",
      8: "Terrain database id used only for battleType 2 (R48 SchemaScriptingMonolith.scm:652-654; game_interpreter_map.cpp:316-318).",
    },
  },
  10720: {
    manual: "testbed/out/manual2003/shopprocessing.htm:90-104",
    note: "The available item ids form a variable-length tail beginning at parameters[4] (R48 SchemaScriptingMonolith.scm:587-595; game_interpreter_map.cpp:390-424). EasyRPG iterates every tail value in order; it does not use a stride of two.",
    params: {
      0: "0 buy and sell, 1 buy only, 2 sell only (testbed/out/manual2003/shopprocessing.htm:97; R48 SchemaScriptingMonolith.scm:580, 589; game_interpreter_map.cpp:398-414).",
      1: "Shop message type (testbed/out/manual2003/shopprocessing.htm:98; R48 SchemaScriptingMonolith.scm:581, 590; game_interpreter_map.cpp:416).",
      2: "Whether the shop has transaction handlers; EasyRPG leaves this field unused (R48 SchemaScriptingMonolith.scm:591; game_interpreter_map.cpp:418-420).",
      3: "R48 labels this slot unknown; EasyRPG does not read it (R48 SchemaScriptingMonolith.scm:592-594; game_interpreter_map.cpp:418-424).",
    },
  },
  10730: {
    manual: "testbed/out/manual2003/innprocessing.htm:90-99",
    params: {
      0: "Inn message mode, not the price mode (R48 CommandsGI_M.scm:97; game_interpreter_map.cpp:456-458).",
      1: "Inn cost; 0 skips the prompt and messages (testbed/out/manual2003/innprocessing.htm:97-99; game_interpreter_map.cpp:457-469).",
      2: "Whether stay/refuse handlers follow; EasyRPG does not read this parameter (R48 CommandsGI_M.scm:99-101; game_interpreter_map.cpp:459-460).",
    },
  },
  10740: {
    manual: "testbed/out/manual2003/nameinputprocessing.htm:90-99",
    params: {
      0: "Actor database id, passed directly to GetActor without decrementing; invalid IDs resolve to no actor (R48 CommandsGI_M.scm:133; game_interpreter_map.cpp:569-587).",
      1: "Initial entry mode: Letters or Symbols (testbed/out/manual2003/nameinputprocessing.htm:97; R48 CommandsGI_M.scm:134).",
      2: "Pre-enter the actor’s original name (testbed/out/manual2003/nameinputprocessing.htm:97; R48 CommandsGI_M.scm:135).",
    },
  },
  10810: {
    manual: "testbed/out/manual2003/transferplayer.htm:90-99",
    params: {
      0: "target map id. The 2000 manual describes the same direct form (testbed/out/manual/utf8/ecmd02/05.htm:5-12). A map id of 0 or less is not prevented by the editor: ReserveTeleport still requests it (game_player.cpp:77-82) and PerformTeleport reports \"Invalid Teleport map id\" (game_player.cpp:100-109).",
      1: "target tile x; read directly, not packed with y (game_interpreter_map.cpp:603-605).",
      2: "target tile y; read directly, not packed with x (game_interpreter_map.cpp:603-605).",
      3: "facing after the teleport: retain (0), up (1), right (2), down (3), left (4) (R48 SchemaScriptingMonolith.scm:486,612). Stored value minus one is passed to SetDirection, so 0 becomes -1 and leaves the direction alone (game_interpreter_map.cpp:607-611; game_player.cpp:115-118). A 2k command has only the three location parameters (R48 CommandsGI_M.scm:137-144).",
    },
  },
  10820: {
    manual: "testbed/out/manual2003/getplayerlocation.htm:90-96",
    params: {
      0: "variable that receives the current map id (game_interpreter.cpp:2311-2318).",
      1: "variable that receives the player x coordinate (game_interpreter.cpp:2311-2318).",
      2: "variable that receives the player y coordinate (game_interpreter.cpp:2311-2318).",
    },
  },
  10830: {
    manual: "testbed/out/manual2003/movetovariablelocation.htm:90-97",
    params: {
      0: "variable holding the target map id (game_interpreter_map.cpp:260-277).",
      1: "variable holding the target x coordinate (game_interpreter_map.cpp:260-277).",
      2: "variable holding the target y coordinate; the direction is always retained (game_interpreter_map.cpp:277).",
    },
  },
  10840: {
    manual: "testbed/out/manual2003/getonoffvehicle.htm:90-102",
  },
  10850: {
    manual: "testbed/out/manual2003/setvehiclelocation.htm:90-105",
    params: {
      0: "small ship (0), large ship (1), airship (2) (setvehiclelocation.htm:97); -1 moves the party, an RPG_RT implementation detail EasyRPG keeps (game_interpreter.cpp:2324-2339). R48 exposes that value as \"party\" (SchemaScripting.scm:23 `scripting_vehicletype_wp`). Other values are warned about and the command does nothing (game_interpreter.cpp:2336-2338).",
      1: "Constant (0) / Store in Variables (1) (setvehiclelocation.htm:97-105; R48 SchemaScriptingMonolith.scm:661-680).",
      2: "constant map id, or the map variable id when valueMode is 1 (game_interpreter.cpp:2342).",
      3: "constant x, or the x variable id when valueMode is 1. The same valueMode selects map, x and y (game_interpreter.cpp:2342-2344).",
      4: "constant y, or the y variable id when valueMode is 1 (game_interpreter.cpp:2344).",
    },
  },
  10860: {
    manual: "testbed/out/manual2003/seteventlocation.htm:90-107",
    params: {
      0: "map event id; \"This Event\" is 10005, and the player/vehicles are 10001-10004 (R48 SchemaGeneral.scm:129; game_character.h:897-903). An unknown id returns no character and the command is silently skipped (game_interpreter.cpp:2388-2390,2406).",
      1: "Constant (0) / Variables (1) (seteventlocation.htm:97-104; R48 SchemaScriptingMonolith.scm:488-506).",
      2: "constant x, or the x variable id when valueMode is 1 (game_interpreter.cpp:2391). The target stays on its current map; no map id is stored (game_interpreter.cpp:2393, seteventlocation.htm:107).",
      3: "constant y, or the y variable id when valueMode is 1 (game_interpreter.cpp:2392).",
      4: "2k3 only: retain (0), up (1), right (2), down (3), left (4) (SchemaScriptingMonolith.scm:486,505). Applied only for the constant form, so the variable form leaves this slot at the editor stack value (game_interpreter.cpp:2395-2405).",
    },
  },
  10870: {
    manual: "testbed/out/manual2003/swapeventlocation.htm:90-99",
    params: {
      0: "map event id; \"This Event\" is 10005 and the player/vehicles are 10001-10004 (R48 SchemaGeneral.scm:129). Unknown ids make the swap a no-op (game_interpreter.cpp:2414-2417).",
      1: "second map event id, same values as eventA (game_interpreter.cpp:2412-2417).",
      2: "Maniacs only: the low nibble selects how eventA is read and the next nibble eventB (0 constant, 1 variable, 2 indirect, 3 switch, 4 switch through variable). 2k/2k3 read only the two ids and never look at this slot (game_interpreter.cpp:2410-2412; game_interpreter_shared.cpp:136-151).",
    },
  },
  10910: {
    manual: "testbed/out/manual2003/getterrainid.htm:90-107",
    params: {
      0: "Constant (0) / Variables (1) (getterrainid.htm:97-105; R48 CommandsGI_0.scm:444-453).",
      1: "constant x, or the x variable id when valueMode is 1 (game_interpreter.cpp:2434). The location is always on the current map (getterrainid.htm:107).",
      2: "constant y, or the y variable id when valueMode is 1 (game_interpreter.cpp:2435).",
      3: "variable that receives the terrain tag (game_interpreter.cpp:2436-2437).",
    },
  },
  10920: {
    manual: "testbed/out/manual2003/geteventlocation.htm:90-108",
    params: {
      0: "Constant (0) / Variables (1) (geteventlocation.htm:97-104; R48 CommandsGI_0.scm:455-464).",
      1: "constant x, or the x variable id when valueMode is 1 (game_interpreter.cpp:2444). The location is always on the current map (geteventlocation.htm:108).",
      2: "constant y, or the y variable id when valueMode is 1 (game_interpreter.cpp:2445).",
      3: "variable that receives the event id, or 0 when no event is on the tile (game_interpreter.cpp:2447-2448).",
    },
  },
  11010: {
    manual: "testbed/out/manual2003/hidescreen.htm:90-103",
    params: {
      0: "-1 Default (the Transfer Player system transition), 0..19 the named transitions, 20 None (SchemaScripting.scm:34); any other value reaches the switch default and becomes TransitionNone, erasing the screen without an effect (game_interpreter.cpp:2537-2539).",
    },
  },
  11020: {
    manual: "testbed/out/manual2003/showscreen.htm:90-100",
    params: {
      0: "Same values as EraseScreen (showscreen.htm:97, SchemaScripting.scm:34); an unknown value becomes TransitionNone (game_interpreter.cpp:2624-2626).",
    },
  },
  11030: {
    manual: "testbed/out/manual2003/tintscreen.htm:90-101",
    params: {
      0: "Color tone 0..200% (tintscreen.htm:97). EasyRPG stores the value and Tone clamps each channel when drawing (game_interpreter.cpp:2642; tone.h:87-91), so higher values are accepted.",
      1: "0..200% (tintscreen.htm:97); EasyRPG clamps the channel at draw time (tone.h:87-91).",
      2: "0..200% (tintscreen.htm:97); EasyRPG clamps the channel at draw time (tone.h:87-91).",
      3: "0..200%, default 100% (tintscreen.htm:97); EasyRPG clamps it at draw time (tone.h:87-91).",
      4: "Tenths of a second (tintscreen.htm:97). The manual does not state an upper bound, so only the runtime integer limit applies.",
      5: "Wait for Completion (tintscreen.htm:97).",
    },
  },
  11040: {
    manual: "testbed/out/manual2003/flashscreen.htm:90-102",
    params: {
      0: "Flash color 0..31, 32 levels (flashscreen.htm:97); EasyRPG multiplies by 8 and Color clamps, so a larger value is accepted (flash.h:64,71-73).",
      1: "0..31 (flashscreen.htm:97); EasyRPG clamps the color component at draw time (flash.h:71-73).",
      2: "0..31 (flashscreen.htm:97); EasyRPG clamps the color component at draw time (flash.h:71-73).",
      3: "Flash Value (V), 0..31 determines the strength (flashscreen.htm:97); EasyRPG uses it as the flash level and clamps it in Flash::MakeColor (flash.h:71-73).",
      4: "0..1000 tenths of a second (flashscreen.htm:99); also the period of a Start Flash, values above 1000 are accepted (game_interpreter.cpp:2659-2671).",
      5: "Wait for Completion (flashscreen.htm:101).",
      6: "0 Flash Duration (one-shot), 1 Start Flash, 2 End Flash (flashscreen.htm:99-101; SchemaScriptingMonolith.scm:538). A 2k3-only slot: EasyRPG reads it only when there are more than 6 parameters and the game uses 2k3 commands, otherwise it always does a one-shot flash (game_interpreter.cpp:2659-2676).",
    },
  },
  11050: {
    manual: "testbed/out/manual2003/shakescreen.htm:90-100",
    params: {
      0: "Power on a 9-level scale 1..9 (shakescreen.htm:98); EasyRPG computes amplitude = 1 + 2 * strength without clamping (shake.h:37-42), so values outside the scale still shake.",
      1: "Speed on a 9-level scale 1..9 (shakescreen.htm:98); it only changes the sine period, no clamping (shake.h:38-39).",
      2: "0..1000 tenths of a second (shakescreen.htm:99); EasyRPG shakes once when it is above 0 and calls ShakeEnd when it is 0 (game_interpreter.cpp:2694-2703).",
      3: "Wait for Completion (shakescreen.htm:100).",
      4: "0 Shake Duration (one-shot), 1 Start Shake, 2 End Shake (shakescreen.htm:99-100; SchemaScriptingMonolith.scm:538). A 2k3-only slot, read only when there are more than 4 parameters and the game uses 2k3 commands (game_interpreter.cpp:2688-2692).",
    },
  },
  11060: {
    manual: "testbed/out/manual2003/scrollmap.htm:90-101",
    params: {
      0: "0 Fix, 1 Unfix, 2 Shift Position, 3 Return to Origin (scrollmap.htm:95-97; SchemaScripting.scm:46). Maniacs adds 4..7, pixel pans that need a 6-parameter variant (game_interpreter_map.cpp:666-695).",
      1: "0 Up, 1 Right, 2 Down, 3 Left (scrollmap.htm:98; SchemaScripting.scm:47; game_player.h:126-129), not the 2/4/6/8 keypad directions. Only read for Shift Position (R48 CommandsGI_M.scm:172); Maniacs modes 4..7 reuse the slot.",
      2: "Distance in tiles, only for Shift Position (scrollmap.htm:98); the editor leaves the slot uninitialized for the other modes (R48 CommandsGI_M.scm:172-174).",
      3: "1..6 with 4 Normal, only for Shift Position and Return to Origin (scrollmap.htm:99; R48 CommandsGI_M.scm:175-177); EasyRPG clamps it to 1..6 (game_interpreter_map.cpp:651,656).",
      4: "Wait for Completion, only for Shift Position and Return to Origin (scrollmap.htm:99).",
    },
  },
  11070: {
    manual: "testbed/out/manual2003/setweathereffects.htm:90-102",
    params: {
      0: "0 None, 1 Rain, 2 Snow, 3 Mist, 4 Sandstorm (setweathereffects.htm:95-96; SchemaScripting.scm:38). 2k knows only None/Rain/Snow, and EasyRPG turns a type above 2 into None on a 2k game (game_interpreter.cpp:2723-2725); an unknown type draws nothing (weather.cpp:44-63,122-134).",
      1: "0 Weak, 1 Medium, 2 Strong, offered only when a weather effect is chosen (setweathereffects.htm:98; R48 CommandsGI_0.scm:503-504); EasyRPG clamps larger values to 2 (game_interpreter.cpp:2721; weather.cpp:109-114).",
    },
  },
  11110: {
    manual: "testbed/out/manual2003/showpicture.htm:90-113",
    note: "The picture filename is com.string, not a numeric parameter (showpicture.htm:103; R48 SchemaScriptingMonolith2.scm:105-116).",
    params: {
      0: "Picture id 1..1000 (showpicture.htm:77); the 2k3 1.12 picture-ID mode at parameter 17 turns the slot into a variable id instead (R48 SchemaScriptingMonolith2.scm:92-94; game_interpreter.cpp:2833,2872-2878).",
      1: "Constant (0) or variable (1) coordinates; Maniacs packs origin bits into this value, so its domain is intentionally omitted (showpicture.htm:101; R48 SchemaScriptingMonolith2.scm:65-73; game_interpreter.cpp:2837-2840,2933).",
      2: "Raw horizontal coordinate or variable id, selected by positionMode; the manual allows coordinates -640..960 but this slot can instead be a variable id, so no numeric domain/range applies (showpicture.htm:101; game_interpreter.cpp:2838-2840).",
      3: "Raw vertical coordinate or variable id, selected by positionMode; the manual allows coordinates -480..720 but this slot can instead be a variable id, so no numeric domain/range applies (showpicture.htm:101; game_interpreter.cpp:2838-2840).",
      4: "Scroll Picture with Map (showpicture.htm:102; R48 SchemaScriptingMonolith2.scm:75; game_interpreter.cpp:2841).",
      5: "Zoom is 0..2000%; in 2k3 1.12 it may be a variable when parameter 20 selects variable scale (showpicture.htm:111; R48 SchemaScriptingMonolith2.scm:88-89,95-96; game_interpreter.cpp:2842,2892).",
      6: "Transparency is 0..100%; in 2k3 1.12 it may be a variable when parameter 21 selects variable mode (showpicture.htm:112; R48 SchemaScriptingMonolith2.scm:90,97-98; game_interpreter.cpp:2845,2901).",
      7: "Whether to use the transparent color (showpicture.htm:105; game_interpreter.cpp:2844).",
      8: "Tint red component; the manual describes tint controls but does not state numeric bounds (showpicture.htm:108; R48 SchemaScriptingMonolith2.scm:79-83).",
      9: "Tint green component; the manual describes tint controls but does not state numeric bounds (showpicture.htm:108; R48 SchemaScriptingMonolith2.scm:79-83).",
      10: "Tint blue component; the manual describes tint controls but does not state numeric bounds (showpicture.htm:108; R48 SchemaScriptingMonolith2.scm:79-83).",
      11: "Tint saturation component; the manual describes tint controls but does not state numeric bounds (showpicture.htm:108; R48 SchemaScriptingMonolith2.scm:79-83).",
      12: "0 None, 1 Rotation, 2 Sine Wave, and Maniacs adds 3, a fixed angle effect (game_pictures.cpp:206, `Effect_maniac_fixed_angle`) (showpicture.htm:110; R48 SchemaScriptingMonolith2.scm:63-64; game_interpreter.cpp:2850).",
      13: "Rotation speed or wave strength; the editor only exposes this when an effect is selected (R48 SchemaScriptingMonolith2.scm:84-85; showpicture.htm:110; game_interpreter.cpp:2851). No numeric bound is stated.",
      14: "Older 2k3 editors expose a separate bottom transparency; its range follows the manual transparency field, while 1.12 uses a single transparency value for both (showpicture.htm:112; R48 SchemaScriptingMonolith2.scm:102-103; game_interpreter.cpp:2853-2864).",
      15: "The 2k3 1.12 layout includes this numeric placeholder; Maniacs uses it as the divisor for fixed-angle picture effects (R48 SchemaScriptingMonolith2.scm:18-25,117-120; game_interpreter.cpp:2935-2942). No editor bound is documented.",
      16: "The 2k3 1.12 layout includes this unused integer slot; Maniacs reads its bit 0 as the fixed-angle effect-power variable mode (R48 SchemaScriptingMonolith2.scm:117-120; game_interpreter.cpp:2935-2937).",
      17: "0 literal picture ID, 1 variable; Maniacs reuses upper bits for additional variable modes, so no Maniacs domain is imposed (R48 SchemaScriptingMonolith2.scm:92-94; game_interpreter.cpp:2872-2878).",
      18: "Number of filename suffix characters to replace (showpicture.htm:103; R48 SchemaScriptingMonolith2.scm:121-124; game_interpreter.cpp:2879-2882). No editor bound is stated.",
      19: "Variable supplying the filename suffix (showpicture.htm:103; R48 SchemaScriptingMonolith2.scm:121-124; game_interpreter.cpp:2879-2882).",
      20: "2k3 1.12 scale constant/variable mode; Maniacs also uses bit flags to encode variable scaling. The later independent-height value at parameters[31] is not in the parameter-type table and is not modelled here (R48 SchemaScriptingMonolith2.scm:125; game_interpreter.cpp:2892-2899).",
      21: "0 constant, 1 variable transparency in the 2k3 1.12 layout (R48 SchemaScriptingMonolith2.scm:97-98; game_interpreter.cpp:2901).",
      22: "Spritesheet split width; the editor exposes the following sheet settings only when this is enabled (showpicture.htm:104; R48 SchemaScriptingMonolith2.scm:126-128; game_interpreter.cpp:2902-2905).",
      23: "Spritesheet split height, only when spritesheet columns are enabled (showpicture.htm:104; R48 SchemaScriptingMonolith2.scm:134-135; game_interpreter.cpp:2902-2906).",
      24: "0 constant frame, 1 variable frame, 2 animation; only with spritesheet enabled (R48 SchemaScriptingMonolith2.scm:112,134-137; game_interpreter.cpp:2907-2914).",
      25: "Frame index or variable id for modes 0/1, animation speed for mode 2; no numeric bound is documented (R48 SchemaScriptingMonolith2.scm:137; game_interpreter.cpp:2908-2914).",
      26: "Play animation once; only shown for animation mode (R48 SchemaScriptingMonolith2.scm:136-138; game_interpreter.cpp:2908-2911).",
      27: "0 hidden, 1..10 the map drawing layers (showpicture.htm:113; R48 SchemaScriptingMonolith2.scm:110,129; game_interpreter.cpp:2917).",
      28: "0 hidden, 1..5 the battle drawing layers (showpicture.htm:113; R48 SchemaScriptingMonolith2.scm:111,130; game_interpreter.cpp:2918).",
      29: "2k3 1.12 automatic erase and screen-effect flags (R48 SchemaScriptingMonolith2.scm:131; game_interpreter.cpp:2919).",
    },
  },
  11120: {
    manual: "testbed/out/manual2003/movepicture.htm:90-100",
    params: {
      0: "Id of the picture whose properties change, 1..1000 like ShowPicture (movepicture.htm:98; showpicture.htm:77); parameter 17 switches the slot to a variable id in the 2k3 1.12 layout (game_interpreter.cpp:2980,3040).",
      1: "Constant (0) or variable (1) coordinates; Maniacs packs origin bits into this value, so its domain is intentionally omitted (showpicture.htm:101; R48 SchemaScriptingMonolith2.scm:65-73; game_interpreter.cpp:2983-2985,3084).",
      2: "Raw horizontal coordinate or variable id, selected by positionMode; no numeric domain/range applies (showpicture.htm:101; game_interpreter.cpp:2984-2985).",
      3: "Raw vertical coordinate or variable id, selected by positionMode; no numeric domain/range applies (showpicture.htm:101; game_interpreter.cpp:2984-2985).",
      4: "Maniacs-only fixed-angle effect mode bits; other editors leave this slot unused (R48 SchemaScriptingMonolith2.scm:18-38; game_interpreter.cpp:3086-3093).",
      5: "Zoom is 0..2000%, and may use a variable in the 2k3 1.12 extension when parameter 20 selects variable scale (showpicture.htm:111; R48 SchemaScriptingMonolith2.scm:88-89,95-96; game_interpreter.cpp:2987,3052).",
      6: "Transparency is 0..100%; the 2k3 1.12 extension may use a variable when parameter 21 selects variable mode (showpicture.htm:112; R48 SchemaScriptingMonolith2.scm:90,97-98; game_interpreter.cpp:2989,3062).",
      7: "Maniacs fixed-angle divisor; not range-limited by the editor (R48 SchemaScriptingMonolith2.scm:18-38; game_interpreter.cpp:3086-3092).",
      8: "Tint red component; the manual does not state numeric bounds (showpicture.htm:108; R48 SchemaScriptingMonolith2.scm:79-83).",
      9: "Tint green component; the manual does not state numeric bounds (showpicture.htm:108; R48 SchemaScriptingMonolith2.scm:79-83).",
      10: "Tint blue component; the manual does not state numeric bounds (showpicture.htm:108; R48 SchemaScriptingMonolith2.scm:79-83).",
      11: "Tint saturation component; the manual does not state numeric bounds (showpicture.htm:108; R48 SchemaScriptingMonolith2.scm:79-83).",
      12: "0 None, 1 Rotation, 2 Sine Wave, and Maniacs adds 3, a fixed angle effect (game_pictures.cpp:206, `Effect_maniac_fixed_angle`) (showpicture.htm:110; R48 SchemaScriptingMonolith2.scm:63-64; game_interpreter.cpp:2995).",
      13: "Rotation speed or wave strength; only exposed when an effect is selected (R48 SchemaScriptingMonolith2.scm:84-85; showpicture.htm:110; game_interpreter.cpp:2995). No numeric bound is stated.",
      14: "Transition duration is 0..1000 tenths of a second (movepicture.htm:99; R48 SchemaScriptingMonolith2.scm:148-150; game_interpreter.cpp:2996,3107).",
      15: "Wait is the editor option; Maniacs reuses this field for its wait/relative/preserve flags (movepicture.htm:100; R48 SchemaScriptingMonolith2.scm:148-150; game_interpreter.cpp:2998-3026).",
      16: "Separate 2k3 bottom transparency, only in layouts with this extra slot; Maniacs uses upper bits of the same field for blend/flip flags, so no Maniacs range is imposed (R48 SchemaScriptingMonolith2.scm:148-151; game_interpreter.cpp:3065-3077,3095-3098).",
      17: "2k3 1.12 uses 0 literal picture ID / 1 variable picture ID; Maniacs packs additional flag bits into this slot, so its domain is omitted (R48 SchemaScriptingMonolith2.scm:157-165; game_interpreter.cpp:3037-3049).",
      18: "The 2k3 1.12 filename suffix field; RPG Maker does not use this extension for Move Picture (R48 SchemaScriptingMonolith2.scm:159-163; game_interpreter.cpp:3040-3042).",
      19: "2k3 1.12 filename replacement value, currently unused by RPG Maker (R48 SchemaScriptingMonolith2.scm:159-163; game_interpreter.cpp:3040-3042).",
      20: "2k3 1.12 constant/variable scale mode; Maniacs uses its flags to support independent dimensions (R48 SchemaScriptingMonolith2.scm:164-165; game_interpreter.cpp:3052-3060).",
      21: "0 constant, 1 variable transparency (R48 SchemaScriptingMonolith2.scm:164-165; game_interpreter.cpp:3062).",
    },
  },
  11130: {
    manual: "testbed/out/manual2003/erasepicture.htm:90-100",
    params: {
      0: "Picture id for Single, first id of the range for Batch, variable id for Variable (erasepicture.htm:97); unused by the Maniacs erase-all mode (game_interpreter.cpp:3135-3180).",
      1: "0 Single constant, 1 Single variable, 2 Batch range, 3 Batch variable (Maniacs), 4 indirect variable (Maniacs), 5 erase all (Maniacs) (erasepicture.htm:97; SchemaScriptingMonolith2.scm:46; game_interpreter.cpp:3142-3183). The slot exists only in the 2k3 1.12 chunk (game_interpreter.cpp:3137).",
      2: "Last picture id of the Batch range, inclusive (erasepicture.htm:97; R48 SchemaScriptingMonolith2.scm:59).",
    },
  },
  11210: {
    manual: "testbed/out/manual2003/showanimationb.htm:90-102",
    params: {
      0: "Battle animation id (showanimationb.htm:97).",
      1: "Player, one of the 3 vehicles, an event id, or This Event (showanimationb.htm:99; SchemaGeneral.scm:129; game_interpreter.cpp:1609-1626).",
      2: "Wait for Completion (showanimationb.htm:101).",
      3: "Show on the Entire Map, tiling the animation (showanimationb.htm:101; game_interpreter_map.cpp:710,719).",
    },
  },
  11310: {
    manual: "testbed/out/manual2003/showhideplayer.htm:90-97",
    params: {
      0: "Transparency ON (0) makes the player transparent, OFF (1) makes it visible again (showhideplayer.htm:97; R48 CommandsGI_0.scm:506-510 labels 1 \"Show Player\", 0 \"Hide Player\"). EasyRPG hides only for 0 and any other value shows (game_interpreter.cpp:3206), and RPG_RT 2003 does the same (decomp.c:271306-271316). EasyRPG also calls ResetThrough (game_interpreter.cpp:3210).",
    },
  },
  11320: {
    manual: "testbed/out/manual2003/flashevent.htm:90-101",
    params: {
      0: "Character id: a map event id, or 10001 player, 10002 boat, 10003 ship, 10004 airship, 10005 This Event, the last map event on the call stack (flashevent.htm:97; R48 SchemaGeneral.scm:129 calls 10005 runningEvent). Resolved with GetCharacter (game_interpreter_map.cpp:737). EasyRPG reads it through ValueOrVariableBitfield, so a Maniacs mode in parameters[7] can make it a variable id (game_interpreter_map.cpp:729; game_interpreter_shared.cpp:139-141); RPG_RT 2003 reads parameters[0] directly (decomp.c:271362).",
      1: "Flash colour 0~31, 32 levels (flashevent.htm:97; R48 CommandsGI_M.scm:216 int_default_31). EasyRPG stores it unclamped (game_interpreter_map.cpp:730; game_character.cpp:1159-1165); RPG_RT 2003 passes parameters[1] as the red field (decomp.c:281956-281958 via FUN_004c0fb4 at 271378).",
      2: "0~31 (flashevent.htm:97; R48 CommandsGI_M.scm:217). EasyRPG: game_interpreter_map.cpp:731; RPG_RT 2003: parameters[2] as green (decomp.c:281956-281958 via FUN_004c0fb4).",
      3: "0~31 (flashevent.htm:97; R48 CommandsGI_M.scm:218). EasyRPG: game_interpreter_map.cpp:732; RPG_RT 2003: parameters[3] as blue (decomp.c:271366, 281960).",
      4: "Flash Value (V), 0~31; a larger value makes the flash stronger, and 31 is recommended (flashevent.htm:97, 99). R48 calls the same slot saturation (CommandsGI_M.scm:220). EasyRPG passes it as the power (game_interpreter_map.cpp:733); RPG_RT 2003 stores parameters[4] as the power (decomp.c:271368, 281962).",
      5: "Duration in 0.1 seconds, 0~1000 (flashevent.htm:97; R48 CommandsGI_M.scm:221 timeSecs/10). EasyRPG: frames = tenths * DEFAULT_FPS / 10 (game_interpreter_map.cpp:735, 740). RPG_RT 2003 multiplies by 6 (decomp.c:271370-271372).",
      6: "Wait until flashing is complete, which the manual calls an [Options] checkbox (flashevent.htm:97; R48 CommandsGI_M.scm:222). EasyRPG waits when parameters[6] > 0 (game_interpreter_map.cpp:736, 742-744); RPG_RT 2003 tests the low byte (decomp.c:271380-271384).",
    },
  },
  11330: {
    manual: "testbed/out/manual2003/moveevent.htm:90-96",
    params: {
      0: "Character id, as for FlashSprite: a map event id or 10001 player, 10002 boat, 10003 ship, 10004 airship, 10005 This Event (setmoveroute.htm:95; R48 SchemaGeneral.scm:129, SchemaScriptingMonolith.scm:378). RPG_RT 2003 reads only parameters[0] (decomp.c:271442-271446). EasyRPG reads bits 8-11 of parameters[2] as a mode (game_interpreter.cpp:3216): mode 1 makes parameters[0] a variable id. The editor has no such mode (R48 CommandsGI_0.scm:512-516), so it is a Maniacs-only mode.",
      1: "Frequency 1~8 (setmoveroute.htm:97; R48 SchemaScriptingMonolith.scm:379 moveFreq, default 6 at SchemaGeneral.scm:142). EasyRPG replaces 0 or more than 8 with 6 (game_interpreter.cpp:3229-3232). RPG_RT 2003 stores parameters[1] and indexes its speed table DAT_004cda10 without a clamp (decomp.c:271490, 282004-282008); what happens to 0 or 9 there is not measured.",
      2: "Repeat Action (setmoveroute.htm:102-104): R48 writes it as the whole value (SchemaScriptingMonolith.scm:380 repeat int_boolean). EasyRPG repeats when ManiacBitmask(parameters[2], 0x1) != 0 (game_interpreter.cpp:3217, 3234; ManiacBitmask returns the raw value outside Maniacs, game_interpreter.cpp:6443-6449). RPG_RT 2003 uses only the low byte (decomp.c:271492-271494). Bits 8-11 are the mode described under eventId.",
      3: "Skip if Cannot Move (setmoveroute.htm:108-110; R48 SchemaScriptingMonolith.scm:381 skippable int_boolean). EasyRPG: route.skippable = parameters[3] != 0 (game_interpreter.cpp:3235). RPG_RT 2003 stores the low byte (decomp.c:271496-271498, 282014-282016).",
    },
  },
  11340: {
    manual: "testbed/out/manual2003/waitforallmovement.htm:90-98",
  },
  11350: {
    manual: "testbed/out/manual2003/stopallmovement.htm:90-95",
  },
  11410: {
    manual: "testbed/out/manual2003/wait.htm:90-101",
    params: {
      0: "Wait time in 0.1 second units when the first mode is chosen (wait.htm:96); SetupWait converts it to frames (game_interpreter.cpp:2049-2056)",
      1: "2k3 adds 0 Time / 1 Wait for Key Input (wait.htm:97); a 2k file always waits the given time because the interpreter only looks at this slot when the 2k3 command set or Maniacs is active (game_interpreter.cpp:2038-2046). Maniacs replaces it with 1-8 wait kinds, so no closed set is claimed there.",
      2: "Maniacs only: the mode that follows a wait kind (game_interpreter.cpp:2048-2056)",
    },
  },
  11510: {
    manual: "testbed/out/manual2003/playbgm.htm:90-104",
    params: {
      0: "fade-in time in milliseconds, 0 starts at once (the editor slider is 0-10 seconds, playbgm.htm:98); EasyRPG clamps 0..10000 and passes it to BGM_Play as milliseconds (game_system.cpp:83-87, 569; audio_generic.cpp:279)",
      1: "0-100 percent (playbgm.htm:99); EasyRPG clamps 0..100 (game_system.cpp:77-81)",
      2: "50-150 percent (playbgm.htm:100); EasyRPG clamps 10..400 because 50..200 is treated as the normal range (game_system.cpp:89-94)",
      3: "0-100 (playbgm.htm:101); EasyRPG clamps 0..100 (game_system.cpp:96-100)",
    },
  },
  11520: {
    manual: "testbed/out/manual2003/fadeoutbgm.htm:90-101",
    params: {
      0: "fade-out time in milliseconds (the editor slider is 0-20 seconds, fadeoutbgm.htm:97); passed to BgmFade (game_interpreter.cpp:2091-2092), which fades without stopping the track (game_system.cpp:141-147; audio_generic.cpp:533-537)",
    },
  },
  11530: {
    manual: "testbed/out/manual2003/memorizecurrentbgm.htm:90-97",
  },
  11540: {
    manual: "testbed/out/manual2003/playmemorizedbgm.htm:90-97",
  },
  11550: {
    manual: "testbed/out/manual2003/playse.htm:90-100",
    params: {
      0: "0-100 percent (playse.htm:98); EasyRPG clamps 0..100 (game_system.cpp:181-184)",
      1: "50-150 percent (playse.htm:98); EasyRPG clamps 10..400 (game_system.cpp:186-190)",
      2: "0-100 (playse.htm:98); EasyRPG clamps 0..100 (game_system.cpp:192-195)",
    },
  },
  11560: {
    manual: "testbed/out/manual2003/playmovie.htm:90-100",
    params: {
      0: "0 Constant, 1 Variable (playmovie.htm:100; R48 CommandsGI_M.scm:238); width and height stay constant while x and y go through ValueOrVariable with this mode (game_interpreter_map.cpp:766-769)",
      1: "X position, 0-320 when mode 0, or the game variable holding it when mode 1 (playmovie.htm:100); R48 CommandsGI_M.scm:239-240 shows xVar/x as the two faces of this one slot",
      2: "Y position, 0-240 when mode 0, or the game variable holding it when mode 1 (playmovie.htm:100); R48 CommandsGI_M.scm:241-242 shows yVar/y as the two faces of this one slot",
      3: "display width, 1-320 (playmovie.htm:100); passed through unchanged (game_interpreter_map.cpp:768)",
      4: "display height, 1-240 (playmovie.htm:100); passed through unchanged (game_interpreter_map.cpp:769)",
    },
  },
  11610: {
    manual: "testbed/out/manual2003/keyinputprocessing.htm:90-141",
    params: {
      0: "game variable that receives the key code (keyinputprocessing.htm:93; game_interpreter.cpp:3327)",
      1: "wait for the key before continuing when nonzero (keyinputprocessing.htm:93; game_interpreter.cpp:3330-3331)",
      2: "legacy \"check all four direction keys\" flag: 2k before 1.50 and 2k3 before 1.05 read this slot, later versions ignore it (game_interpreter.cpp:3365-3390; R48 SchemaScriptingKII.scm:23-27)",
      3: "detect the decision key (5, Enter/Space/Z) (keyinputprocessing.htm:103; game_interpreter.cpp:3360); Maniacs also reads bit 1 (mouse) here (game_interpreter.cpp:3349-3357)",
      4: "detect the cancel key (6, Esc/X/...) (keyinputprocessing.htm:104; game_interpreter.cpp:3361); Maniacs also reads bit 1 (mouse) here",
      5: "detect Shift (2k 1.50+, 2k3 1.05+; game_interpreter.cpp:3376-3381, 3408-3412); a 2k3 file with 15 parameters stores the \"number keys\" flag here and moves Shift to parameter 9 (game_interpreter.cpp:3391-3403)",
      6: "detect Down (2k 1.50+, 2k3 1.05+); the 15-parameter 2k3 form stores the \"operators\" flag here",
      7: "detect Left (2k 1.50+, 2k3 1.05+); the 15-parameter 2k3 form stores the timer variable id here (game_interpreter.cpp:3393)",
      8: "detect Right (2k 1.50+, 2k3 1.05+); the 15-parameter 2k3 form stores the \"timed\" flag here",
      9: "detect Up (2k 1.50+, 2k3 1.05+); the 15-parameter 2k3 form stores Shift here and puts Up at parameter 13",
    },
  },
  11710: {
    manual: "testbed/out/manual2003/changetileset.htm:90-99",
    params: {
      0: "tileset id from the database (changetileset.htm:97); applied with SetChipset (game_interpreter.cpp:3455-3461)",
    },
  },
  11720: {
    manual: "testbed/out/manual2003/changeparallaxback.htm:90-99",
    params: {
      0: "loop the parallax horizontally (changeparallaxback.htm:97; game_interpreter.cpp:3477)",
      1: "loop the parallax vertically (changeparallaxback.htm:97; game_interpreter.cpp:3478)",
      2: "scroll automatically horizontally when nonzero (game_interpreter.cpp:3479)",
      3: "horizontal auto-scroll speed, -8..8 (changeparallaxback.htm:97); read through ValueOrVariableBitfield (game_interpreter.cpp:3480)",
      4: "scroll automatically vertically when nonzero (game_interpreter.cpp:3482)",
      5: "vertical auto-scroll speed, -8..8 (changeparallaxback.htm:97); read through ValueOrVariableBitfield (game_interpreter.cpp:3483)",
    },
  },
  11740: {
    manual: "testbed/out/manual2003/setencounterrate.htm:90-99",
    params: {
      0: "average number of steps between encounters, 0-999 (setencounterrate.htm:97); stored as given (game_interpreter.cpp:3497-3499)",
    },
  },
  11750: {
    manual: "testbed/out/manual2003/changetile.htm:90-101",
    params: {
      0: "substitute on the upper layer when nonzero, otherwise the lower layer (changetile.htm:98; game_interpreter.cpp:3505-3507, 3512-3515)",
      1: "tile id to replace, relative to the chosen layer (R48 CommandsGI_0.scm:557); all occurrences change (changetile.htm:100)",
      2: "replacement tile id, relative to the chosen layer (R48 CommandsGI_0.scm:558)",
    },
  },
  11810: {
    manual: "testbed/out/manual2003/setteleportationpoint.htm:90-101",
    params: {
      0: "0 add a target, 1 remove the target of mapId (setteleportationpoint.htm:97-99; R48 SchemaScriptingMonolith.scm:518-524); the interpreter removes for any nonzero value (game_interpreter.cpp:3521-3526)",
      1: "target map id (setteleportationpoint.htm:97-99); used by both variants (game_interpreter.cpp:3521, 3524, 3532)",
      2: "target X position; only read when adding (game_interpreter.cpp:3528, 3532)",
      3: "target Y position; only read when adding (game_interpreter.cpp:3529, 3532)",
      4: "turn a switch on after teleporting; only read when adding (setteleportationpoint.htm:98; game_interpreter.cpp:3530)",
      5: "switch turned on after teleporting; uninitialized when switchOn is 0 (R48 SchemaScriptingMonolith.scm:530)",
    },
  },
  11820: {
    manual: "testbed/out/manual2003/teleportationonoff.htm:90-100",
    params: {
      0: "0 Disable, 1 Enable (teleportationonoff.htm:98; R48 CommandsGI_0.scm:569-573); the interpreter enables for any nonzero value (game_interpreter.cpp:3537-3538)",
    },
  },
  11830: {
    manual: "testbed/out/manual2003/setescapelocation.htm:90-102",
    params: {
      0: "destination map the party escapes to (setescapelocation.htm:100-101; game_interpreter.cpp:3542, 3547)",
      1: "destination X position (setescapelocation.htm:101; game_interpreter.cpp:3543)",
      2: "destination Y position (setescapelocation.htm:101; game_interpreter.cpp:3544)",
      3: "turn a switch on after escaping (setescapelocation.htm:102; game_interpreter.cpp:3545)",
      4: "switch turned on after escaping; uninitialized when switchOn is 0 (R48 CommandsGI_0.scm:583-584)",
    },
  },
  11840: {
    manual: "testbed/out/manual2003/changeescapeaccess.htm:90-100",
    params: {
      0: "0 Disable, 1 Enable (changeescapeaccess.htm:97; R48 CommandsGI_0.scm:586-589); the interpreter enables for any nonzero value (game_interpreter.cpp:3552-3553)",
    },
  },
  11910: {
    manual: "testbed/out/manual2003/opensavemenu.htm:90-95",
    params: {
      0: "absent or 0 opens the save screen; 1-7 (Maniacs patch) and 200-209 (EasyRPG extension) are the values the handler knows (game_interpreter_map.cpp:789-833). Not in the editor (R48 CommandsGI_M.scm:246-248).",
      1: "actor reference mode for systemFunction 200-209 (game_interpreter_map.cpp:811-833)",
      2: "actor id or variable holding it for systemFunction 200-209 (game_interpreter_map.cpp:811-833)",
      3: "mode selecting whether actorIndex holds a database actor id or a variable id (ValueOrVariable(parameters[3], parameters[4]), game_interpreter_map.cpp:811-833)",
      4: "database actor id, or the variable holding it, for systemFunction 200-209 (game_interpreter_map.cpp:811-833)",
    },
  },
  11930: {
    manual: "testbed/out/manual2003/changesaveaccess.htm:90-101",
    params: {
      0: "0 Disable, 1 Enable (changesaveaccess.htm:98; R48 CommandsGI_0.scm:591-594); the interpreter enables for any nonzero value (game_interpreter.cpp:3557-3558)",
    },
  },
  11950: {
    manual: "testbed/out/manual2003/openmenuscreen.htm:90-97",
  },
  11960: {
    manual: "testbed/out/manual2003/changemenuaccess.htm:90-98",
    params: {
      0: "0 disable the menu, 1 allow it (changemenuaccess.htm:96; R48 CommandsGI_0.scm:596-599); the interpreter enables for any nonzero value (game_interpreter.cpp:3562-3563)",
    },
  },
  12010: {
    manual: "testbed/out/manual2003/conditionalbranch.htm:96-160",
    params: {
      0: "0 switch, 1 variable, 2 timer 1, 3 money, 4 item, 5 actor, 6 character facing, 7 vehicle, 8 decision key, 9 BGM looped; 2k3 v1.11 adds 10 timer 2 and 11 other (savestate / playtest / ATB wait / fullscreen, gated by IsRPG2k3ECommands); Maniacs adds 12 other, 13 switch through variable, 14 indirect variable, 15 string comparison and 16 expression; any other value prints \"Branch {} unsupported\" and takes the else side (game_interpreter.cpp:3566-3990).",
      1: "Per type, the first argument: switch id, variable id, timer seconds, money amount, item id, actor id, character id, vehicle id, or for Maniacs 12 the sub-code (0 loaded this frame, 1 joypad, 2 window focus, 3 file output), 13 the switch-id variable, 14 the indirect variable, 15 the packed string modes (low nibble left, high nibble right). Type 16 stores its expression bytecode from index 6 (game_interpreter.cpp:3571-3990).",
      2: "Also per type: switch state (0 ON, 1 OFF), variable operand type (0 constant, 1 variable; Maniacs also 2-4), timer/gold comparison (0 >=, 1 <=), item possession (0 held, 1 not held), actor condition (0 in party, 1 name, 2 level, 3 HP, 4 skill, 5 equipment, 6 state), facing (0 down, 1 left, 2 right, 3 up), vehicle id (0 boat, 1 ship, 2 airship); for Maniacs 15 the right-hand string index.",
      3: "The compared value: constant or variable id for type 1, the level/HP/skill/equipment/state id for an actor condition, or the left-hand string index for Maniacs 15.",
      4: "Per type: the variable comparison operator (0 =, 1 >=, 2 <=, 3 >, 4 <, 5 !=; CheckOperator, game_interpreter.cpp:3592), the actor id mode for Maniacs actor conditions (0 constant, 1 variable), or for Maniacs 15 the low 2 bits of the string operator plus bit 8 for ignore case (game_interpreter.cpp:3631-3634).",
      5: "Whether an Else Branch follows; the editor writes it and `commands/conditional-branch-structure` compares it with the block (EasyRPG does not read it, it skips to 22010 on a false condition, game_interpreter.cpp:3800-3812)",
    },
  },
  12110: {
    manual: "testbed/out/manual2003/label.htm:90-97",
    params: {
      0: "Label number; JumpToLabel searches the whole list for the first command with this id (game_interpreter.cpp:3853-3877)",
    },
  },
  12120: {
    manual: "testbed/out/manual2003/jumptolabel.htm:90-99",
    params: {
      0: "id of a Label command (12110) in the same command list; the interpreter scans for the first Label whose parameters[0] matches (game_interpreter.cpp:3853-3872), and R48 gives both commands the same `labelId` slot (CommandsGI_0.scm:626-636).",
    },
  },
  12210: {
    manual: "testbed/out/manual2003/loop.htm:92-95",
    params: {
      0: "Maniacs only: infinite when absent or 0, X times (1), count up (2), count down (3), while (4), do-while (5); R48's 2k base has no parameters (CommandsGI_0.scm:638-643) and the 2003 manual says \"There are no settings\". Other types skip to EndLoop (game_interpreter.cpp:3874-3912).",
      1: "Maniacs bitfield: low bits make the begin/end values variable references, bits 8+ the comparison operator (game_interpreter.cpp:3892-3894).",
      2: "Maniacs begin value or variable id (game_interpreter.cpp:3892).",
      3: "Maniacs end value for count up/down and while loops; unused by the X-times form (game_interpreter.cpp:3893,3896-3907).",
      4: "Maniacs variable that receives the current loop index when positive (game_interpreter.cpp:3927-3931).",
    },
  },
  12220: {
    manual: "testbed/out/manual2003/breakloop.htm:92-97",
  },
  12310: {
    manual: "testbed/out/manual2003/endeventprocessing.htm:90-94",
  },
  12320: {
    manual: "testbed/out/manual2003/eraseevent.htm:90-97",
  },
  12330: {
    manual: "testbed/out/manual2003/callevent.htm:6-24",
    params: {
      0: "0 common event, 1 map event with a constant id, 2 map event through variables (id and page); Maniacs adds 3 common event by variable and 4 indirect (game_interpreter.cpp:4085-4112). Other values are skipped by the interpreter (4095-4097, 4112-4113).",
      1: "common event id for 0/3/4, map event id for 1, variable id for 2",
      2: "page number for 1, page variable id for 2; unknown to the editor otherwise (R48 CommandsGI_0.scm:668,674 `(P 1 unk. int)`)",
    },
  },
  12410: {
    manual: "testbed/out/manual2003/comment.htm:90-99",
    params: {
      0: "comment text in com.string; length is unlimited and the command has no effect at run time, comment.htm:93-99; R48 CommandsGI_0.scm:31-35; EasyRPG game_interpreter.cpp:2162-2170.",
    },
  },
  12420: {
    manual: "testbed/out/manual2003/gameover.htm:92-99",
  },
  12510: {
    manual: "testbed/out/manual2003/returntotitlescreen.htm:92-99",
  },
  13110: {
    manual: "testbed/out/manual2003/changeenemyhp.htm:98-102",
    params: {
      0: "0-based troop slot (R48 CommandsGI_B.scm:37); an invalid slot warns and is skipped (game_interpreter_battle.cpp:370-374)",
      1: "0 increase, 1 decrease (changeenemyhp.htm:99); the interpreter negates the change for any nonzero value (game_interpreter_battle.cpp:396-398)",
      2: "0 constant in value, 1 variable in value, 2 percentage of current HP (changeenemyhp.htm:100; R48 SchemaScripting.scm:50). The 2000 editor offers only constant/variable (testbed/out/manual/utf8/becmd/13.htm:22); EasyRPG evaluates 2 on 2k too (game_interpreter_battle.cpp:391-393).",
      3: "HP amount (1~999 in 2k3, 0~9999 in 2k), variable id for 1, percentage for 2; the whole command is skipped when the target is already dead (game_interpreter_battle.cpp:380-381, game_battler.cpp:481-483)",
      4: "allow the change to defeat the enemy (changeenemyhp.htm:102); when 0 a lethal amount leaves 1 HP (game_battler.cpp:486-488)",
    },
  },
  13120: {
    manual: "testbed/out/manual2003/changeenemymp.htm:98-101",
    params: {
      0: "0-based troop slot (R48 CommandsGI_B.scm:48); an invalid slot warns and is skipped (game_interpreter_battle.cpp:416-420)",
      1: "0 increase, 1 decrease (changeenemymp.htm:99); the interpreter negates the change for any nonzero value (game_interpreter_battle.cpp:435-436)",
      2: "0 constant in value, 1 variable in value (changeenemymp.htm:100; R48 CommandsGI_B.scm:50). There is no percentage operand: the interpreter switch has only those two cases (game_interpreter_battle.cpp:426-433).",
      3: "MP amount (1~9999 in 2k3, 0~999 in 2k) or variable id (testbed/out/manual/utf8/becmd/14.htm:20); stored through SetSp (game_interpreter_battle.cpp:438-440)",
    },
  },
  13130: {
    manual: "testbed/out/manual2003/changeenemystate.htm:97-99",
    params: {
      0: "0-based troop slot (R48 CommandsGI_B.scm:58); an invalid slot warns and is skipped (game_interpreter_battle.cpp:446-450)",
      1: "0 add the state, 1 remove it (changeenemystate.htm:98); the interpreter removes for any nonzero value (game_interpreter_battle.cpp:452-459)",
      2: "state id (R48 CommandsGI_B.scm:60); an id the state list does not hold is ignored by AddState/RemoveState",
    },
  },
  13150: {
    manual: "testbed/out/manual/utf8/becmd/16.htm:12",
    params: {
      0: "0-based troop slot (R48 CommandsGI_B.scm:62-66); the handler calls SetHidden(false) (game_interpreter_battle.cpp:463-470)",
    },
  },
  13210: {
    manual: "testbed/out/manual2003/changebattleback.htm:93-98",
    params: {
      0: "background image name; it lives in EventCommand.string, not in a numbered parameter (R48 CommandsGI_B.scm:68-71; game_interpreter_battle.cpp:474-476)",
    },
  },
  13260: {
    manual: "testbed/out/manual2003/showanimationa.htm:90-100",
    params: {
      0: "Battle animation database id; an invalid id is warned about and skipped (R48 CommandsGI_B.scm:73-77; game_interpreter_battle.cpp:479-480).",
      1: "Target is -1 for the whole party; otherwise it is a 0-based enemy slot, or an actor database id when targetPlayerParty is enabled (R48 SchemaScriptingMonolith3.scm:18, 23-25; game_interpreter_battle.cpp:481, 491-524).",
      2: "Wait for the battle animation to finish (R48 SchemaScriptingMonolith3.scm:25; game_interpreter_battle.cpp:482, 528-530).",
      3: "When present, 1 targets allies instead of enemies; this optional 2k3 field is read only when parameters has more than three entries (R48 SchemaScriptingMonolith3.scm:22; game_interpreter_battle.cpp:485-487).",
    },
  },
  13310: {
    manual: "testbed/out/manual2003/battleeventsa.htm:90-127",
    params: {
      0: "0 switch, 1 variable, 2 actor can act, 3 enemy can act, 4 enemy is current target, 5 actor used a battle command (R48 SchemaScriptingMonolith3.scm:38-44; game_interpreter_battle.cpp:545-623).",
      1: "Meaning depends on condition: switch/variable/actor id or enemy slot; condition 5 uses the actor id here (R48 SchemaScriptingMonolith3.scm:48-72; game_interpreter_battle.cpp:548, 552, 587, 598, 610-618).",
      2: "For a switch condition, 0 checks on and 1 checks off; for a variable condition, 0 compares with a constant and 1 with another variable (R48 SchemaScriptingMonolith3.scm:49-56; game_interpreter_battle.cpp:548, 552-556).",
      3: "Variable comparison constant, or variable id when comparisonMode is 1 (R48 SchemaScriptingMonolith3.scm:58-62; game_interpreter_battle.cpp:553-557).",
      4: "Variable comparison operator: equal, greater/equal, less/equal, greater, less, not equal (testbed/out/manual2003/battleeventsa.htm:110-118; R48 SchemaScriptingMonolith3.scm:52-56; game_interpreter_battle.cpp:558-582).",
    },
  },
  13410: {
    manual: "testbed/out/manual2003/abortbattle.htm:92-95",
    params: {
      0: "the command has no settings (abortbattle.htm:95); R48 marks the record string field as `_ string` (CommandsGI_B.scm:79-82), and the handler ignores the whole command object (game_interpreter_battle.cpp:535-537)",
    },
  },
  20110: {
    manual: "testbed/out/manual2003/showtext.htm:97-120",
    note: "A continuation line of the Show Text block; the text is in com.string and shares the block with 10110 (R48 CommandsGI_0.scm:283-300)",
  },
  20140: {
    manual: "testbed/out/manual2003/showchoices.htm:101-121",
    params: {
      0: "option 1..4 (0..3), or the branch taken when the player cancels (4); R48 CommandsGI_0.scm:68-73 `(p choiceIndex choice_index_magic)` with SchemaScripting.scm:52-56 mapping 0 to a choice and 4 to the invisible cancel option. The interpreter dispatches only indices below the visible choice count (game_interpreter.cpp:901) and reads this slot at :1056-1062; the cancel index comes from window_message.cpp:839.",
    },
  },
  20141: {
    manual: "testbed/out/manual2003/showchoices.htm:101-121",
  },
  20710: {
    manual: "testbed/out/manual2003/battleprocessing.htm:118-119",
    note: "Win branch of [Battle Processing] with [If Defeated] set to [Conditional Branch] (battleprocessing.htm:119); the EscapeHandler/DefeatHandler/EndBattle markers follow in the same indentation block (game_interpreter_map.cpp:375).",
  },
  20711: {
    manual: "testbed/out/manual2003/battleprocessing.htm:118",
  },
  20712: {
    manual: "testbed/out/manual2003/battleprocessing.htm:119",
  },
  20713: {
    manual: "testbed/out/manual2003/battleprocessing.htm:118-119",
  },
  20720: {
    manual: "testbed/out/manual2003/shopprocessing.htm:104",
    note: "Transaction branch of [Shop Processing] with [Player bought or sold] enabled (shopprocessing.htm:104); NoTransaction/EndShop follow (R48 CommandsGI_M.scm:65-71; game_interpreter_map.cpp:207, 444-446).",
  },
  20721: {
    manual: "testbed/out/manual2003/shopprocessing.htm:104",
  },
  20722: {
    manual: "testbed/out/manual2003/shopprocessing.htm:104",
  },
  20730: {
    manual: "testbed/out/manual2003/innprocessing.htm:90-99",
    note: "Stay branch of [Inn Processing] with [Player stayed...] enabled (innprocessing.htm:97); NoStay/EndInn follow (R48 CommandsGI_M.scm:101-107; game_interpreter_map.cpp:215, 557-559).",
  },
  20731: {
    manual: "testbed/out/manual2003/innprocessing.htm:90-99",
  },
  20732: {
    manual: "testbed/out/manual2003/innprocessing.htm:90-99",
  },
  22010: {
    manual: "testbed/out/manual2003/conditionalbranch.htm:96-160",
  },
  22011: {
    manual: "testbed/out/manual2003/conditionalbranch.htm:96-160",
  },
  22210: {
    manual: "testbed/out/manual2003/loop.htm:92-95",
    params: {
      0: "Maniacs only: 1 X times, 2 count up, 3 count down, 4 while, 5 do-while; absent or 0 is an ordinary infinite loop and other values fall through (game_interpreter.cpp:3971-3990). The 2k/2k3 command has no parameters (R48 CommandsGI_0.scm:592-597).",
      1: "Maniacs bitfield: bits 0/1 make the current/end value variable references, bits 8+ the operator; types 4 and 5 re-read the variables each iteration (game_interpreter.cpp:3993-4000)",
      2: "Maniacs: current loop value, or the variable holding it",
      3: "Maniacs: end value, or the variable holding it",
      4: "Maniacs: variable that receives the current loop value, only written when it is above 0 (game_interpreter.cpp:4014-4017)",
    },
  },
  22410: {
    manual: "testbed/out/manual2003/comment.htm:90-99",
    params: {
      0: "2k3 comment continuation/end in com.string; there is no separate manual page, so this cites comment.htm and R48 CommandsGI_0.scm:37-40. EasyRPG ignores it like 12410 (game_interpreter.cpp:2162-2170).",
    },
  },
  23310: {
    manual: "testbed/out/manual2003/battleeventsa.htm:127",
    note: "Else marker of the battle conditional branch; the manual describes it as the branch created when [Set handling when conditions do not apply] is enabled (battleeventsa.htm:127). No parameter: R48 CommandsGI_B.scm:92-99 and game_interpreter_battle.cpp:635-637 read only the indentation.",
  },
  23311: {
    manual: "testbed/out/manual2003/battleeventsa.htm:127",
    note: "Closing marker of the battle conditional branch (R48 CommandsGI_B.scm:101-107); the handler ignores the whole command (game_interpreter_battle.cpp:639-641).",
  },
}

export interface SharedNotes {
  readonly note?: string
  readonly params?: Readonly<Record<number, string>>
}

export const SHARED_NOTES: Readonly<Record<string, SharedNotes>> = {
  ACTOR_TARGET_PARAMS: {
    params: {
      0: "0 entire party, 1 the actor in actorId (Fixed), 2 the actor whose id is in the variable in actorId (Variable); any other value targets nobody (game_interpreter.cpp:1574-1607)",
      1: "actor id for 1, variable id for 2; ignored for 0 (R48 CommandsGI_0.scm:175-177)",
    },
  },
  PARTY_TARGET_PARAMS: {
    params: {
      0: "0 entire party, 1 fixed actor, 2 actor from the variable named by actorId (changelevel.htm:97-115; R48 SchemaScripting.scm:14); other modes target nobody (game_interpreter.cpp:1574-1607)",
      1: "actor id for targetMode 1, variable id for 2; ignored for the entire party (R48 CommandsGI_0.scm:174-177)",
    },
  },
  VALUE_MODE: {
    note: "0 constant in value, 1 value of the variable in value; Maniacs adds 2 read the variable whose id is in value, 3 read the switch in value, 4 read the switch whose id is in value (game_interpreter_shared.cpp:101-128). The base runtimes turn 2-4 into -1, so the operand flips to the opposite direction by 1 (line 110-111).",
  },
}
