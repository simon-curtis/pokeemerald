import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(9, 26, 26, 32, 12769, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(10, 26, 26, 32, 12770, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(9, 26, 10, 26) == True{} : Bool}

law cell_2:
  {Model.cell(11, 26, 26, 32, 12289, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(10, 26, 11, 26) == True{} : Bool}

law cell_3:
  {Model.cell(12, 26, 26, 32, 12289, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(11, 26, 12, 26) == True{} : Bool}

law cell_4:
  {Model.cell(13, 26, 26, 32, 12289, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(12, 26, 13, 26) == True{} : Bool}

law cell_5:
  {Model.cell(13, 25, 26, 32, 12301, 2, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(13, 26, 13, 25) == True{} : Bool}

law cell_6:
  {Model.cell(13, 24, 26, 32, 12301, 2, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(13, 25, 13, 24) == True{} : Bool}

law cell_7:
  {Model.cell(13, 23, 26, 32, 12301, 2, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(13, 24, 13, 23) == True{} : Bool}

law cell_8:
  {Model.cell(13, 22, 26, 32, 12289, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(13, 23, 13, 22) == True{} : Bool}

law cell_9:
  {Model.cell(13, 21, 26, 32, 12289, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(13, 22, 13, 21) == True{} : Bool}

law cell_10:
  {Model.cell(13, 20, 26, 32, 12289, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(13, 21, 13, 20) == True{} : Bool}

law cell_11:
  {Model.cell(13, 19, 26, 32, 12289, 0, False{}) == True{} : Bool}

law step_11:
  {Model.adjacent(13, 20, 13, 19) == True{} : Bool}

law cell_12:
  {Model.cell(13, 18, 26, 32, 12289, 0, False{}) == True{} : Bool}

law step_12:
  {Model.adjacent(13, 19, 13, 18) == True{} : Bool}

law cell_13:
  {Model.cell(14, 18, 26, 32, 12289, 0, False{}) == True{} : Bool}

law step_13:
  {Model.adjacent(13, 18, 14, 18) == True{} : Bool}

law cell_14:
  {Model.cell(15, 18, 26, 32, 12289, 0, False{}) == True{} : Bool}

law step_14:
  {Model.adjacent(14, 18, 15, 18) == True{} : Bool}

law cell_15:
  {Model.cell(15, 17, 26, 32, 12289, 0, False{}) == True{} : Bool}

law step_15:
  {Model.adjacent(15, 18, 15, 17) == True{} : Bool}

law cell_16:
  {Model.cell(15, 16, 26, 32, 12301, 2, False{}) == True{} : Bool}

law step_16:
  {Model.adjacent(15, 17, 15, 16) == True{} : Bool}

law cell_17:
  {Model.cell(16, 16, 26, 32, 12289, 0, False{}) == True{} : Bool}

law step_17:
  {Model.adjacent(15, 16, 16, 16) == True{} : Bool}

law cell_18:
  {Model.cell(17, 16, 26, 32, 12289, 0, False{}) == True{} : Bool}

law step_18:
  {Model.adjacent(16, 16, 17, 16) == True{} : Bool}

law cell_19:
  {Model.cell(17, 15, 26, 32, 12289, 0, False{}) == True{} : Bool}

law step_19:
  {Model.adjacent(17, 16, 17, 15) == True{} : Bool}

law cell_20:
  {Model.cell(17, 14, 26, 32, 12770, 0, False{}) == True{} : Bool}

law step_20:
  {Model.adjacent(17, 15, 17, 14) == True{} : Bool}

law cell_21:
  {Model.cell(17, 13, 26, 32, 12762, 0, False{}) == True{} : Bool}

law step_21:
  {Model.adjacent(17, 14, 17, 13) == True{} : Bool}

law cell_22:
  {Model.cell(17, 12, 26, 32, 12754, 0, False{}) == True{} : Bool}

law step_22:
  {Model.adjacent(17, 13, 17, 12) == True{} : Bool}

law cell_23:
  {Model.cell(17, 11, 26, 32, 12289, 0, False{}) == True{} : Bool}

law step_23:
  {Model.adjacent(17, 12, 17, 11) == True{} : Bool}

law cell_24:
  {Model.cell(17, 10, 26, 32, 12801, 0, False{}) == True{} : Bool}

law step_24:
  {Model.adjacent(17, 11, 17, 10) == True{} : Bool}
