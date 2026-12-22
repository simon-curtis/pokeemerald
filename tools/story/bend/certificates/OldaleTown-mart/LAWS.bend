import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(10, 19, 20, 20, 12761, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(10, 18, 20, 20, 12769, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(10, 19, 10, 18) == True{} : Bool}

law cell_2:
  {Model.cell(11, 18, 20, 20, 12769, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(10, 18, 11, 18) == True{} : Bool}

law cell_3:
  {Model.cell(12, 18, 20, 20, 12769, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(11, 18, 12, 18) == True{} : Bool}

law cell_4:
  {Model.cell(13, 18, 20, 20, 12770, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(12, 18, 13, 18) == True{} : Bool}

law cell_5:
  {Model.cell(13, 17, 20, 20, 12762, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(13, 18, 13, 17) == True{} : Bool}

law cell_6:
  {Model.cell(13, 16, 20, 20, 12762, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(13, 17, 13, 16) == True{} : Bool}

law cell_7:
  {Model.cell(13, 15, 20, 20, 12762, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(13, 16, 13, 15) == True{} : Bool}

law cell_8:
  {Model.cell(13, 14, 20, 20, 12762, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(13, 15, 13, 14) == True{} : Bool}

law cell_9:
  {Model.cell(13, 13, 20, 20, 12762, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(13, 14, 13, 13) == True{} : Bool}

law cell_10:
  {Model.cell(13, 12, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(13, 13, 13, 12) == True{} : Bool}

law cell_11:
  {Model.cell(13, 11, 20, 20, 12762, 0, False{}) == True{} : Bool}

law step_11:
  {Model.adjacent(13, 12, 13, 11) == True{} : Bool}

law cell_12:
  {Model.cell(13, 10, 20, 20, 12762, 0, False{}) == True{} : Bool}

law step_12:
  {Model.adjacent(13, 11, 13, 10) == True{} : Bool}

law cell_13:
  {Model.cell(13, 9, 20, 20, 12762, 0, False{}) == True{} : Bool}

law step_13:
  {Model.adjacent(13, 10, 13, 9) == True{} : Bool}

law cell_14:
  {Model.cell(13, 8, 20, 20, 12754, 0, False{}) == True{} : Bool}

law step_14:
  {Model.adjacent(13, 9, 13, 8) == True{} : Bool}

law cell_15:
  {Model.cell(14, 8, 20, 20, 12908, 0, False{}) == True{} : Bool}

law step_15:
  {Model.adjacent(13, 8, 14, 8) == True{} : Bool}

law cell_16:
  {Model.cell(14, 7, 20, 20, 12753, 0, False{}) == True{} : Bool}

law step_16:
  {Model.adjacent(14, 8, 14, 7) == True{} : Bool}
